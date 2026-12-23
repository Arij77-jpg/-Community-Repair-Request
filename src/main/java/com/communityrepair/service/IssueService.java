package com.communityrepair.service;

import com.communityrepair.dto.CommentDto;
import com.communityrepair.dto.HistoryEntryDto;
import com.communityrepair.dto.IssueDetailDto;
import com.communityrepair.dto.PublicIssueDto;
import com.communityrepair.dto.PublicStatsDto;
import com.communityrepair.dto.ReportForm;
import com.communityrepair.dto.StaffIssueDto;
import com.communityrepair.dto.TrackingDto;
import com.communityrepair.dto.UserOptionDto;
import com.communityrepair.model.Category;
import com.communityrepair.model.Comment;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Role;
import com.communityrepair.model.StatusChange;
import com.communityrepair.model.User;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.repository.IssueRepository;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.CurrentUser;
import jakarta.ejb.Stateless;
import jakarta.inject.Inject;
import jakarta.persistence.OptimisticLockException;
import jakarta.transaction.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static com.communityrepair.model.IssueStatus.CLAIMED;
import static com.communityrepair.model.IssueStatus.CLOSED;
import static com.communityrepair.model.IssueStatus.IN_PROGRESS;
import static com.communityrepair.model.IssueStatus.OPEN;
import static com.communityrepair.model.IssueStatus.REJECTED;
import static com.communityrepair.model.IssueStatus.RESOLVED;

/**
 * Every rule about issues lives here: who may report, claim, move, assign, release and comment, and
 * which status moves are allowed. Servlets and REST resources only translate HTTP to calls to this class,
 * so the web path and the API path are protected by the same checks.
 *
 * Reads return DTOs built inside the transaction, so lazy associations are loaded here and no entity
 * reaches a JSP or a JSON body.
 */
@Stateless
public class IssueService {

    /** Forward moves the technician holding the issue (or an admin) may make. */
    private static final Map<IssueStatus, Set<IssueStatus>> HOLDER_MOVES = Map.of(
            CLAIMED, Set.of(IN_PROGRESS),
            IN_PROGRESS, Set.of(RESOLVED),
            RESOLVED, Set.of(CLOSED));

    /** Statuses from which an admin may release (back to OPEN) or reassign an issue. */
    private static final Set<IssueStatus> HELD = Set.of(CLAIMED, IN_PROGRESS);

    private static final int CODE_ATTEMPTS = 5;

    @Inject
    IssueRepository issues;

    @Inject
    CategoryRepository categories;

    @Inject
    UserRepository users;

    @Inject
    CurrentUser currentUser;

    @Inject
    TrackingCodeGenerator codes;

    /** A field, not Instant.now() everywhere, so the unit tests can fix the time. */
    Clock clock = Clock.systemUTC();

    // ================================================================ public side (residents)

    /** A resident reports a problem. No login. Returns the ticket code the resident keeps. */
    @Transactional
    public String report(ReportForm form) {
        Category category = categories.findById(form.getCategoryId())
                .filter(Category::isActive)
                .orElseThrow(() -> new InvalidInputException("categoryId", "Choose a category from the list."));
        Instant now = clock.instant();
        String code = newTrackingCode();
        Issue issue = new Issue(code, form.getTitle().strip(), form.getDescription().strip(),
                form.getLocation().strip(), form.getPriority(), category,
                blankToNull(form.getReporterName()), blankToNull(form.getReporterContact()), now);
        issues.save(issue);
        issues.saveStatusChange(new StatusChange(issue, null, OPEN, null, "Reported", now));
        return code;
    }

    /** The resident's tracking page. Public data only: no reporter details, no internal comments. */
    public TrackingDto track(String code) {
        String normalized = TrackingCodeGenerator.normalize(code);
        Issue issue = issues.findByTrackingCode(normalized)
                .orElseThrow(() -> new NotFoundException("No request matches this ticket code."));
        List<HistoryEntryDto> history = issues.findHistory(issue.getId()).stream()
                .map(HistoryEntryDto::forPublic).toList();
        List<CommentDto> comments = issues.findComments(issue.getId(), false).stream()
                .map(CommentDto::forPublic).toList();
        return new TrackingDto(issue.getTrackingCode(), PublicIssueDto.from(issue, clock.instant()), history, comments);
    }

    /** The public issue list. Any filter may be null. */
    public List<PublicIssueDto> listPublic(IssueStatus status, Long categoryId) {
        Instant now = clock.instant();
        return issues.search(status, categoryId, null).stream().map(i -> PublicIssueDto.from(i, now)).toList();
    }

    /** The figures on the home page. Rejected reports are not counted. */
    public PublicStatsDto publicStats() {
        Map<IssueStatus, Long> n = issues.countByStatus();
        return new PublicStatsDto(
                n.getOrDefault(OPEN, 0L),
                n.getOrDefault(CLAIMED, 0L) + n.getOrDefault(IN_PROGRESS, 0L),
                n.getOrDefault(RESOLVED, 0L) + n.getOrDefault(CLOSED, 0L));
    }

    // ================================================================ staff side: reads

    /** The staff issue list. {@code mineOnly}: only the issues the current user holds. */
    public List<StaffIssueDto> listForStaff(IssueStatus status, Long categoryId, boolean mineOnly) {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Instant now = clock.instant();
        Long holder = mineOnly ? currentUser.getId() : null;
        return issues.search(status, categoryId, holder).stream().map(i -> StaffIssueDto.from(i, now)).toList();
    }

    public IssueDetailDto detail(Long issueId) {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Issue issue = load(issueId);
        boolean admin = currentUser.isAdmin();
        return new IssueDetailDto(
                StaffIssueDto.from(issue, clock.instant()),
                issues.findHistory(issueId).stream().map(HistoryEntryDto::forStaff).toList(),
                issues.findComments(issueId, true).stream().map(CommentDto::forStaff).toList(),
                allowedMoves(issue),
                isHolderOrAdmin(issue),
                admin && HELD.contains(issue.getStatus()),
                admin && (issue.getStatus() == OPEN || HELD.contains(issue.getStatus())));
    }

    /** Number of issues per status, every status present (0 when none), in the enum's order. */
    public Map<IssueStatus, Long> countByStatus() {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Map<IssueStatus, Long> counts = new EnumMap<>(IssueStatus.class);
        for (IssueStatus s : IssueStatus.values()) {
            counts.put(s, 0L);
        }
        counts.putAll(issues.countByStatus());
        return counts;
    }

    /** The admin's "assign to" list. */
    public List<UserOptionDto> assignableTechnicians() {
        currentUser.requireRole(Role.ADMIN);
        return users.findActiveByRole(Role.TECHNICIAN).stream().map(UserOptionDto::from).toList();
    }

    // ================================================================ the hard part: claiming

    /**
     * Claims an OPEN, unclaimed issue for the current user. Exactly one of two simultaneous claims wins.
     *
     * The decision is made by ONE conditional UPDATE in the database (IssueRepository#claim), never by
     * "read claimedBy, check null, write" in Java, which lets two requests both read null.
     *
     * @throws IssueAlreadyClaimedException someone else won (409, a friendly message on the page)
     * @throws InvalidStatusChangeException the issue is no longer OPEN (rejected, closed...) (409)
     * @throws NotFoundException            no such issue (404)
     */
    @Transactional
    public void claim(Long issueId) {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Instant now = clock.instant();

        int won = issues.claim(issueId, currentUser.getId(), now);

        // Read the issue only AFTER the bulk update: it is not in the persistence context yet, so this is
        // a fresh read of the row as it is now (our own claim, or the winner's committed claim).
        Issue issue = load(issueId);
        if (won == 0) {
            User holder = issue.getClaimedBy();
            if (holder != null && holder.getId().equals(currentUser.getId())) {
                throw new IssueAlreadyClaimedException("You already hold this issue.");
            }
            if (holder != null) {
                throw new IssueAlreadyClaimedException(
                        "Too late: " + holder.getFullName() + " has already claimed this issue.");
            }
            throw new InvalidStatusChangeException(
                    "Only an open issue can be claimed. This one is " + issue.getStatus().getLabel() + ".");
        }
        issues.saveStatusChange(new StatusChange(issue, OPEN, CLAIMED, me(), "Claimed", now));
    }

    // ================================================================ staff side: other writes

    /**
     * Moves an issue forward (CLAIMED -> IN_PROGRESS -> RESOLVED -> CLOSED), or rejects an OPEN issue (admin).
     *
     * @param expectedVersion the version the user's page showed; null skips this check (the @Version
     *                        check at flush still protects against a change at the very same moment)
     */
    @Transactional
    public void changeStatus(Long issueId, IssueStatus target, Long expectedVersion, String note) {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Issue issue = load(issueId);
        checkVersion(issue, expectedVersion);
        requireHolderOrAdmin(issue);
        IssueStatus from = issue.getStatus();
        if (target == null || !allowedMoves(issue).contains(target)) {
            throw new InvalidStatusChangeException("An issue that is " + from.getLabel() + " cannot move to "
                    + (target == null ? "that status" : target.getLabel()) + ".");
        }
        Instant now = clock.instant();
        issue.setStatus(target);
        issue.setUpdatedAt(now);
        issues.saveStatusChange(new StatusChange(issue, from, target, me(), blankToNull(note), now));
        flush();
    }

    /** Admin: gives an open or held issue to a technician (assign, or reassign from someone else). */
    @Transactional
    public void assign(Long issueId, Long technicianId, Long expectedVersion) {
        currentUser.requireRole(Role.ADMIN);
        Issue issue = load(issueId);
        checkVersion(issue, expectedVersion);
        IssueStatus from = issue.getStatus();
        if (from != OPEN && !HELD.contains(from)) {
            throw new InvalidStatusChangeException("An issue that is " + from.getLabel() + " cannot be assigned.");
        }
        User technician = Optional.ofNullable(technicianId).flatMap(users::findById)
                .filter(u -> u.isActive() && u.getRole() == Role.TECHNICIAN)
                .orElseThrow(() -> new InvalidInputException("technicianId", "Choose an active technician."));
        if (issue.getClaimedBy() != null && issue.getClaimedBy().getId().equals(technician.getId())) {
            throw new InvalidInputException("technicianId",
                    "This issue is already assigned to " + technician.getFullName() + ".");
        }
        Instant now = clock.instant();
        IssueStatus to = from == OPEN ? CLAIMED : from;
        issue.setClaimedBy(technician, now);
        issue.setStatus(to);
        issue.setUpdatedAt(now);
        issues.saveStatusChange(new StatusChange(issue, from, to, me(),
                "Assigned to " + technician.getFullName(), now));
        flush();
    }

    /** Admin: takes a held issue back to OPEN with no holder, so anyone can claim it again. */
    @Transactional
    public void release(Long issueId, Long expectedVersion) {
        currentUser.requireRole(Role.ADMIN);
        Issue issue = load(issueId);
        checkVersion(issue, expectedVersion);
        IssueStatus from = issue.getStatus();
        if (!HELD.contains(from)) {
            throw new InvalidStatusChangeException("Only a claimed or in-progress issue can be released.");
        }
        Instant now = clock.instant();
        issue.setClaimedBy(null, now);
        issue.setStatus(OPEN);
        issue.setUpdatedAt(now);
        issues.saveStatusChange(new StatusChange(issue, from, OPEN, me(), "Released by an administrator", now));
        flush();
    }

    /** The holder or an admin adds a comment. Internal comments never reach the resident. */
    @Transactional
    public CommentDto addComment(Long issueId, String body, boolean internal) {
        currentUser.requireRole(Role.TECHNICIAN, Role.ADMIN);
        Issue issue = load(issueId);
        requireHolderOrAdmin(issue);
        if (body == null || body.isBlank()) {
            throw new InvalidInputException("body", "Write a comment.");
        }
        Comment comment = issues.saveComment(new Comment(issue, me(), body.strip(), internal, clock.instant()));
        return CommentDto.forStaff(comment);
    }

    // ================================================================ rules and helpers

    /** The statuses the current user may move this issue to. Also used to choose the buttons to show. */
    List<IssueStatus> allowedMoves(Issue issue) {
        List<IssueStatus> moves = new ArrayList<>();
        if (isHolderOrAdmin(issue)) {
            moves.addAll(HOLDER_MOVES.getOrDefault(issue.getStatus(), Set.of()));
        }
        if (currentUser.isAdmin() && issue.getStatus() == OPEN) {
            moves.add(REJECTED);
        }
        moves.sort(null); // enum order, so the buttons always appear in the same order
        return moves;
    }

    private boolean isHolderOrAdmin(Issue issue) {
        if (currentUser.isAdmin()) {
            return true;
        }
        User holder = issue.getClaimedBy();
        return holder != null && holder.getId().equals(currentUser.getId());
    }

    /** "Not yours" (R7): a technician may only change the issues they hold. */
    private void requireHolderOrAdmin(Issue issue) {
        if (!isHolderOrAdmin(issue)) {
            throw new AccessDeniedException(
                    "This issue is not yours: only the technician who holds it, or an admin, can change it.");
        }
    }

    /** The page was loaded before somebody else's change: refuse instead of overwriting it. */
    private void checkVersion(Issue issue, Long expectedVersion) {
        if (expectedVersion != null && expectedVersion != issue.getVersion()) {
            throw new ConcurrentChangeException();
        }
    }

    /** Writes now, so a @Version conflict at the very same moment becomes a clear 409 here, not a 500 at commit. */
    private void flush() {
        try {
            issues.flush();
        } catch (OptimisticLockException e) {
            throw new ConcurrentChangeException();
        }
    }

    private Issue load(Long issueId) {
        if (issueId == null) {
            throw new NotFoundException("No issue was given.");
        }
        return issues.findById(issueId)
                .orElseThrow(() -> new NotFoundException("Issue " + issueId + " does not exist."));
    }

    private User me() {
        return users.findById(currentUser.getId()).orElseThrow(NotAuthenticatedException::new);
    }

    private String newTrackingCode() {
        for (int attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
            String code = codes.next();
            if (!issues.existsByTrackingCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Could not generate a unique tracking code");
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
