package com.communityrepair.service;

import com.communityrepair.model.Category;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.Role;
import com.communityrepair.model.StatusChange;
import com.communityrepair.model.User;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.repository.H2Cleaner;
import com.communityrepair.repository.IssueRepository;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.CurrentUser;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * THE proof for the hard part (design note, section 5): the real IssueService and IssueRepository,
 * real transactions, a real H2 database, and several technicians pressing "claim" at the same moment.
 *
 * Each thread has its own EntityManager and transaction, like two HTTP requests on the server. A
 * CountDownLatch holds every thread at the starting line and releases them together.
 *
 * Protects: exactly one winner, every loser gets a clean IssueAlreadyClaimedException (not a crash and
 * not a silent overwrite), the stored holder is the winner, and only one CLAIMED history line exists.
 * Removing "claimedBy IS NULL AND status = :open" from IssueRepository#claim makes this test fail.
 */
class ConcurrentClaimH2Test {

    private static final Instant T0 = Instant.parse("2026-12-01T08:00:00Z");

    private static EntityManagerFactory emf;
    private EntityManager setup;
    private Category category;
    private final List<User> technicians = new ArrayList<>();
    private User admin;

    private enum Outcome { WON, ALREADY_CLAIMED }

    @BeforeAll
    static void createFactory() {
        emf = Persistence.createEntityManagerFactory("repairTest");
    }

    @AfterAll
    static void closeFactory() {
        emf.close();
    }

    @BeforeEach
    void createData() {
        setup = emf.createEntityManager();
        H2Cleaner.deleteAll(setup);
        setup.getTransaction().begin();
        category = new Category("Street lighting", null);
        setup.persist(category);
        technicians.clear();
        for (int i = 1; i <= 8; i++) {
            User tech = new User("tech" + i, "$2a$12$hash", "Technician " + i, Role.TECHNICIAN);
            setup.persist(tech);
            technicians.add(tech);
        }
        admin = new User("admin", "$2a$12$hash", "Admin", Role.ADMIN);
        setup.persist(admin);
        setup.getTransaction().commit();
    }

    @AfterEach
    void closeSetup() {
        setup.close();
    }

    @RepeatedTest(10)
    void twoSimultaneousClaimsGiveOneWinnerAndOneCleanFailure() throws Exception {
        Long issueId = openIssue();

        List<Outcome> outcomes = claimAtTheSameTime(issueId, technicians.subList(0, 2));

        assertEquals(1, count(outcomes, Outcome.WON), "exactly one claim must win");
        assertEquals(1, count(outcomes, Outcome.ALREADY_CLAIMED), "the other must fail cleanly");
        assertStoredWinnerIsTheOnlyOne(issueId, outcomes, technicians.subList(0, 2));
    }

    @Test
    void eightSimultaneousClaimsStillGiveExactlyOneWinner() throws Exception {
        Long issueId = openIssue();

        List<Outcome> outcomes = claimAtTheSameTime(issueId, technicians);

        assertEquals(1, count(outcomes, Outcome.WON));
        assertEquals(7, count(outcomes, Outcome.ALREADY_CLAIMED));
        assertStoredWinnerIsTheOnlyOne(issueId, outcomes, technicians);
    }

    @Test
    void claimingAnAlreadyClaimedIssueFailsCleanly() {
        Long issueId = openIssue();
        inTransaction(technicians.get(0), service -> service.claim(issueId));

        IssueAlreadyClaimedException e = assertThrows(IssueAlreadyClaimedException.class,
                () -> inTransaction(technicians.get(1), service -> service.claim(issueId)));
        assertTrue(e.getMessage().contains("Technician 1"), "the message names who holds the issue");
    }

    @Test
    void claimingARejectedIssueIsRefused() {
        Long issueId = openIssue();
        inTransaction(admin, service -> service.changeStatus(issueId, IssueStatus.REJECTED, null, "Duplicate"));

        assertThrows(InvalidStatusChangeException.class,
                () -> inTransaction(technicians.get(0), service -> service.claim(issueId)));
    }

    /**
     * Why the claim UPDATE also bumps the version: an admin screen loaded the issue while it was OPEN,
     * a technician claims it, then the admin assigns it to someone else. Without the version bump the
     * admin would silently overwrite the technician's claim.
     */
    @Test
    void adminAssignOnAStaleIssueLosesToAClaimMadeInBetween() {
        Long issueId = openIssue();
        EntityManager adminEm = emf.createEntityManager();
        try {
            IssueService adminService = serviceFor(adminEm, admin);
            adminEm.getTransaction().begin();
            adminEm.find(Issue.class, issueId); // the admin's transaction has the issue as it was: OPEN, v0

            inTransaction(technicians.get(0), service -> service.claim(issueId)); // committed meanwhile

            assertThrows(ConcurrentChangeException.class,
                    () -> adminService.assign(issueId, technicians.get(1).getId(), null));
        } finally {
            if (adminEm.getTransaction().isActive()) {
                adminEm.getTransaction().rollback();
            }
            adminEm.close();
        }
        Issue stored = setup.find(Issue.class, issueId);
        setup.refresh(stored);
        assertEquals(technicians.get(0).getId(), stored.getClaimedBy().getId(), "the claim is kept");
    }

    // ---------------------------------------------------------------- helpers

    private List<Outcome> claimAtTheSameTime(Long issueId, List<User> claimants) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(claimants.size());
        CountDownLatch ready = new CountDownLatch(claimants.size());
        CountDownLatch go = new CountDownLatch(1);
        try {
            List<Future<Outcome>> futures = new ArrayList<>();
            for (User claimant : claimants) {
                futures.add(pool.submit(() -> {
                    EntityManager em = emf.createEntityManager();
                    try {
                        IssueService service = serviceFor(em, claimant);
                        em.getTransaction().begin();
                        ready.countDown();
                        go.await(); // everybody presses "claim" at the same moment
                        try {
                            service.claim(issueId);
                            em.getTransaction().commit();
                            return Outcome.WON;
                        } catch (IssueAlreadyClaimedException e) {
                            em.getTransaction().rollback(); // what the container does for @ApplicationException(rollback = true)
                            return Outcome.ALREADY_CLAIMED;
                        }
                    } finally {
                        em.close();
                    }
                }));
            }
            assertTrue(ready.await(10, TimeUnit.SECONDS));
            go.countDown();
            List<Outcome> outcomes = new ArrayList<>();
            for (Future<Outcome> future : futures) {
                outcomes.add(future.get(30, TimeUnit.SECONDS)); // any other exception fails the test here
            }
            return outcomes;
        } finally {
            pool.shutdownNow();
        }
    }

    private void assertStoredWinnerIsTheOnlyOne(Long issueId, List<Outcome> outcomes, List<User> claimants) {
        User winner = claimants.get(outcomes.indexOf(Outcome.WON));
        EntityManager em = emf.createEntityManager();
        try {
            Issue stored = em.find(Issue.class, issueId);
            assertEquals(IssueStatus.CLAIMED, stored.getStatus());
            assertEquals(winner.getId(), stored.getClaimedBy().getId(), "the stored holder is the winner");
            List<StatusChange> claims = new IssueRepository(em).findHistory(issueId).stream()
                    .filter(s -> s.getToStatus() == IssueStatus.CLAIMED).toList();
            assertEquals(1, claims.size(), "only the winner's claim is in the history");
        } finally {
            em.close();
        }
    }

    private Long openIssue() {
        setup.getTransaction().begin();
        Issue issue = new Issue("CR-RACE-" + System.nanoTime() % 10000, "Lamp off", "Dark street", "Main street",
                Priority.HIGH, setup.find(Category.class, category.getId()), null, null, T0);
        setup.persist(issue);
        setup.getTransaction().commit();
        setup.clear();
        return issue.getId();
    }

    private interface Work {
        void run(IssueService service);
    }

    private void inTransaction(User who, Work work) {
        EntityManager em = emf.createEntityManager();
        try {
            em.getTransaction().begin();
            work.run(serviceFor(em, who));
            em.getTransaction().commit();
        } finally {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            em.close();
        }
    }

    /** The service wired by hand, as CDI would, on this thread's own EntityManager. */
    private static IssueService serviceFor(EntityManager em, User who) {
        CurrentUser currentUser = new CurrentUser();
        currentUser.login(who);
        IssueService service = new IssueService();
        service.issues = new IssueRepository(em);
        service.categories = new CategoryRepository(em);
        service.users = new UserRepository(em);
        service.currentUser = currentUser;
        service.codes = new TrackingCodeGenerator();
        return service;
    }

    private static long count(List<Outcome> outcomes, Outcome wanted) {
        return outcomes.stream().filter(o -> o == wanted).count();
    }
}
