package com.communityrepair.repository;

import com.communityrepair.model.Comment;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.StatusChange;
import com.communityrepair.model.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * All database access for issues, their history and their comments.
 * Fixed queries are JPQL with named parameters; the filtered list uses the Criteria API, so optional
 * filters never require building a query string.
 */
@ApplicationScoped
public class IssueRepository {

    @PersistenceContext(unitName = "repairPU")
    private EntityManager em;

    protected IssueRepository() {
        // for CDI
    }

    /** Used by the H2 integration tests, which have no container. */
    public IssueRepository(EntityManager em) {
        this.em = em;
    }

    // ---------------------------------------------------------------- the hard part

    /**
     * Claims an issue in ONE statement. The database checks the WHERE clause and writes the new values
     * atomically, under the row lock it takes for the update. If two technicians race, the second
     * UPDATE waits for the first to commit, then finds claimedBy no longer NULL and changes 0 rows.
     *
     * The version is incremented too, so an admin screen that loaded the issue before the claim gets an
     * optimistic-lock failure instead of silently overwriting it.
     *
     * This is a bulk update: it bypasses the persistence context. The caller must not use an Issue
     * loaded earlier in the same transaction; it re-reads the issue after the update.
     *
     * @return 1 if this call won the issue, 0 if it was already claimed, not OPEN, or does not exist
     */
    public int claim(Long issueId, Long userId, Instant now) {
        return em.createQuery("""
                        UPDATE Issue i
                           SET i.claimedBy = :me, i.status = :claimed, i.claimedAt = :now,
                               i.updatedAt = :now, i.version = i.version + 1
                         WHERE i.id = :id AND i.claimedBy IS NULL AND i.status = :open
                        """)
                .setParameter("me", em.getReference(User.class, userId))
                .setParameter("claimed", IssueStatus.CLAIMED)
                .setParameter("now", now)
                .setParameter("id", issueId)
                .setParameter("open", IssueStatus.OPEN)
                .executeUpdate();
    }

    // ---------------------------------------------------------------- reads

    public Optional<Issue> findById(Long id) {
        return Optional.ofNullable(em.find(Issue.class, id));
    }

    public Optional<Issue> findByTrackingCode(String code) {
        return em.createQuery("""
                        SELECT i FROM Issue i JOIN FETCH i.category LEFT JOIN FETCH i.claimedBy
                         WHERE i.trackingCode = :code
                        """, Issue.class)
                .setParameter("code", code)
                .getResultStream()
                .findFirst();
    }

    public boolean existsByTrackingCode(String code) {
        return em.createQuery("SELECT COUNT(i) FROM Issue i WHERE i.trackingCode = :code", Long.class)
                .setParameter("code", code)
                .getSingleResult() > 0;
    }

    /**
     * The issue list: optional status, category and holder filters, most urgent first, then oldest first.
     * Any filter may be null, meaning "all".
     */
    public List<Issue> search(IssueStatus status, Long categoryId, Long claimedById) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Issue> query = cb.createQuery(Issue.class);
        Root<Issue> issue = query.from(Issue.class);
        issue.fetch("category", JoinType.INNER);
        issue.fetch("claimedBy", JoinType.LEFT);

        List<Predicate> where = new ArrayList<>();
        if (status != null) {
            where.add(cb.equal(issue.get("status"), status));
        }
        if (categoryId != null) {
            where.add(cb.equal(issue.get("category").get("id"), categoryId));
        }
        if (claimedById != null) {
            where.add(cb.equal(issue.get("claimedBy").get("id"), claimedById));
        }
        query.select(issue).where(where.toArray(Predicate[]::new));

        // Priority is stored as text; sort it by urgency, not alphabetically.
        Expression<Integer> urgency = cb.<Integer>selectCase()
                .when(cb.equal(issue.get("priority"), Priority.URGENT), 0)
                .when(cb.equal(issue.get("priority"), Priority.HIGH), 1)
                .when(cb.equal(issue.get("priority"), Priority.MEDIUM), 2)
                .otherwise(3);
        query.orderBy(cb.asc(urgency), cb.asc(issue.get("createdAt")), cb.asc(issue.get("id")));

        return em.createQuery(query).getResultList();
    }

    public List<StatusChange> findHistory(Long issueId) {
        return em.createQuery("""
                        SELECT s FROM StatusChange s LEFT JOIN FETCH s.changedBy
                         WHERE s.issue.id = :issueId
                         ORDER BY s.changedAt, s.id
                        """, StatusChange.class)
                .setParameter("issueId", issueId)
                .getResultList();
    }

    /** @param includeInternal false for the resident's page: internal comments are left out by the query */
    public List<Comment> findComments(Long issueId, boolean includeInternal) {
        return em.createQuery("""
                        SELECT c FROM Comment c JOIN FETCH c.author
                         WHERE c.issue.id = :issueId AND (c.internal = false OR :includeInternal = true)
                         ORDER BY c.createdAt, c.id
                        """, Comment.class)
                .setParameter("issueId", issueId)
                .setParameter("includeInternal", includeInternal)
                .getResultList();
    }

    /** Number of issues per status, for the dashboard. Statuses with no issue are missing from the map. */
    public Map<IssueStatus, Long> countByStatus() {
        return em.createQuery("SELECT i.status, COUNT(i) FROM Issue i GROUP BY i.status", Object[].class)
                .getResultStream()
                .collect(Collectors.toMap(row -> (IssueStatus) row[0], row -> (Long) row[1]));
    }

    public long count() {
        return em.createQuery("SELECT COUNT(i) FROM Issue i", Long.class).getSingleResult();
    }

    // ---------------------------------------------------------------- writes

    public Issue save(Issue issue) {
        em.persist(issue);
        return issue;
    }

    public StatusChange saveStatusChange(StatusChange change) {
        em.persist(change);
        return change;
    }

    public Comment saveComment(Comment comment) {
        em.persist(comment);
        return comment;
    }

    /**
     * Sends pending changes to the database now, so an optimistic-lock conflict is raised inside the
     * service method (where it is turned into a clear message) instead of at commit time.
     */
    public void flush() {
        em.flush();
    }
}
