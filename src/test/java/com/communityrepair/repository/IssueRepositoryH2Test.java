package com.communityrepair.repository;

import com.communityrepair.model.Category;
import com.communityrepair.model.Comment;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Integration test: IssueRepository's real queries against H2.
 * Protects: the filters and the urgency ordering of the issue list, the tracking-code lookup, hiding
 * internal comments from residents, and the conditional claim UPDATE (1 row the first time, 0 after).
 */
class IssueRepositoryH2Test {

    private static final Instant T0 = Instant.parse("2026-12-01T08:00:00Z");

    private static EntityManagerFactory emf;
    private EntityManager em;
    private IssueRepository issues;
    private Category plumbing;
    private Category lighting;
    private User tech1;
    private User tech2;

    @BeforeAll
    static void createFactory() {
        emf = Persistence.createEntityManagerFactory("repairTest");
    }

    @AfterAll
    static void closeFactory() {
        emf.close();
    }

    @BeforeEach
    void open() {
        em = emf.createEntityManager();
        issues = new IssueRepository(em);
        H2Cleaner.deleteAll(em);
        plumbing = new Category("Plumbing", null);
        lighting = new Category("Street lighting", null);
        tech1 = new User("tech1", "$2a$12$hash", "Tech One", Role.TECHNICIAN);
        tech2 = new User("tech2", "$2a$12$hash", "Tech Two", Role.TECHNICIAN);
        inTransaction(() -> {
            em.persist(plumbing);
            em.persist(lighting);
            em.persist(tech1);
            em.persist(tech2);
            return null;
        });
    }

    @AfterEach
    void close() {
        if (em.getTransaction().isActive()) {
            em.getTransaction().rollback();
        }
        em.close();
    }

    private <T> T inTransaction(Supplier<T> work) {
        em.getTransaction().begin();
        T result = work.get();
        em.getTransaction().commit();
        em.clear();
        return result;
    }

    private Issue newIssue(String code, Priority priority, Category category, Instant createdAt) {
        return inTransaction(() -> issues.save(
                new Issue(code, "Title " + code, "Description", "Somewhere", priority, category, null, null, createdAt)));
    }

    @Test
    void searchSortsByUrgencyThenAge() {
        newIssue("CR-LOW1-0001", Priority.LOW, plumbing, T0);
        newIssue("CR-URG1-0002", Priority.URGENT, plumbing, T0.plusSeconds(60));
        newIssue("CR-HIG1-0003", Priority.HIGH, lighting, T0.plusSeconds(30));
        newIssue("CR-HIG2-0004", Priority.HIGH, plumbing, T0);

        List<String> codes = issues.search(null, null, null).stream().map(Issue::getTrackingCode).toList();

        // Not alphabetical (HIGH, LOW, MEDIUM, URGENT): urgent first, and for equal priority the oldest first.
        assertEquals(List.of("CR-URG1-0002", "CR-HIG2-0004", "CR-HIG1-0003", "CR-LOW1-0001"), codes);
    }

    @Test
    void searchFiltersByStatusCategoryAndHolder() {
        Issue a = newIssue("CR-AAAA-0001", Priority.LOW, plumbing, T0);
        newIssue("CR-BBBB-0002", Priority.LOW, lighting, T0);
        inTransaction(() -> issues.claim(a.getId(), tech1.getId(), T0));

        assertEquals(1, issues.search(IssueStatus.OPEN, null, null).size());
        assertEquals("CR-AAAA-0001", issues.search(null, plumbing.getId(), null).getFirst().getTrackingCode());
        assertEquals("CR-AAAA-0001", issues.search(null, null, tech1.getId()).getFirst().getTrackingCode());
        assertTrue(issues.search(null, null, tech2.getId()).isEmpty());
        assertTrue(issues.search(IssueStatus.CLAIMED, lighting.getId(), null).isEmpty());
    }

    @Test
    void findByTrackingCodeFindsOnlyThatIssue() {
        newIssue("CR-7K4M-9QX2", Priority.MEDIUM, plumbing, T0);

        assertTrue(issues.findByTrackingCode("CR-7K4M-9QX2").isPresent());
        assertTrue(issues.findByTrackingCode("CR-0000-0000").isEmpty());
        assertTrue(issues.existsByTrackingCode("CR-7K4M-9QX2"));
    }

    @Test
    void conditionalClaimChangesOneRowThenNone() {
        Issue issue = newIssue("CR-CLAI-M001", Priority.HIGH, plumbing, T0);

        int first = inTransaction(() -> issues.claim(issue.getId(), tech1.getId(), T0));
        int second = inTransaction(() -> issues.claim(issue.getId(), tech2.getId(), T0));

        assertEquals(1, first);
        assertEquals(0, second);
        Issue stored = issues.findById(issue.getId()).orElseThrow();
        assertEquals(tech1.getId(), stored.getClaimedBy().getId());
        assertEquals(IssueStatus.CLAIMED, stored.getStatus());
        assertEquals(1, stored.getVersion(), "the claim must bump the version, so stale screens are detected");
    }

    @Test
    void residentsDoNotGetInternalComments() {
        Issue issue = newIssue("CR-COMM-0001", Priority.LOW, plumbing, T0);
        inTransaction(() -> {
            Issue managed = em.find(Issue.class, issue.getId());
            User author = em.find(User.class, tech1.getId());
            issues.saveComment(new Comment(managed, author, "We come tomorrow", false, T0));
            issues.saveComment(new Comment(managed, author, "Needs a new part, order it", true, T0.plusSeconds(1)));
            return null;
        });

        assertEquals(List.of("We come tomorrow"),
                issues.findComments(issue.getId(), false).stream().map(Comment::getBody).toList());
        assertEquals(2, issues.findComments(issue.getId(), true).size());
    }

    @Test
    void countByStatusGroupsIssues() {
        Issue a = newIssue("CR-CNT1-0001", Priority.LOW, plumbing, T0);
        newIssue("CR-CNT2-0002", Priority.LOW, plumbing, T0);
        inTransaction(() -> issues.claim(a.getId(), tech1.getId(), T0));

        Map<IssueStatus, Long> counts = issues.countByStatus();

        assertEquals(1L, counts.get(IssueStatus.OPEN));
        assertEquals(1L, counts.get(IssueStatus.CLAIMED));
    }
}
