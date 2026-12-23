package com.communityrepair.service;

import com.communityrepair.dto.CommentDto;
import com.communityrepair.dto.IssueDetailDto;
import com.communityrepair.dto.ReportForm;
import com.communityrepair.dto.TrackingDto;
import com.communityrepair.model.Category;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.Role;
import com.communityrepair.model.StatusChange;
import com.communityrepair.model.User;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.repository.IssueRepository;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.CurrentUser;
import jakarta.persistence.OptimisticLockException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static com.communityrepair.testsupport.TestData.NOW;
import static com.communityrepair.testsupport.TestData.category;
import static com.communityrepair.testsupport.TestData.issue;
import static com.communityrepair.testsupport.TestData.user;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests of IssueService with mocked repositories (no database).
 * Protects the issue rules: reporting, the outcome of a claim (won / already claimed / not open / missing),
 * "not yours", the allowed status moves, stale versions, admin-only actions, and that a resident's
 * tracking page gets no private data.
 */
@ExtendWith(MockitoExtension.class)
class IssueServiceTest {

    @Mock
    IssueRepository issues;

    @Mock
    CategoryRepository categories;

    @Mock
    UserRepository users;

    @Mock
    TrackingCodeGenerator codes;

    private final CurrentUser currentUser = new CurrentUser();
    private IssueService service;

    private final Category lighting = category(1, "Street lighting");
    private final User tech1 = user(10, "tech1", Role.TECHNICIAN);
    private final User tech2 = user(11, "tech2", Role.TECHNICIAN);
    private final User admin = user(20, "admin", Role.ADMIN);

    @BeforeEach
    void wire() {
        service = new IssueService();
        service.issues = issues;
        service.categories = categories;
        service.users = users;
        service.currentUser = currentUser;
        service.codes = codes;
        service.clock = Clock.fixed(NOW, ZoneOffset.UTC);
        lenient().when(users.findById(10L)).thenReturn(Optional.of(tech1));
        lenient().when(users.findById(11L)).thenReturn(Optional.of(tech2));
        lenient().when(users.findById(20L)).thenReturn(Optional.of(admin));
    }

    private ReportForm validForm() {
        ReportForm form = new ReportForm();
        form.setCategoryId(1L);
        form.setTitle("  Lamp off ");
        form.setDescription("Dark street");
        form.setLocation("Main street");
        form.setPriority(Priority.HIGH);
        form.setReporterName("   ");
        return form;
    }

    // ------------------------------------------------------------ report and track

    @Test
    void reportCreatesAnOpenIssueWithAFirstHistoryLine() {
        when(categories.findById(1L)).thenReturn(Optional.of(lighting));
        when(codes.next()).thenReturn("CR-AAAA-BBBB");

        String code = service.report(validForm());

        assertEquals("CR-AAAA-BBBB", code);
        ArgumentCaptor<Issue> saved = ArgumentCaptor.forClass(Issue.class);
        verify(issues).save(saved.capture());
        assertEquals("Lamp off", saved.getValue().getTitle());
        assertEquals(IssueStatus.OPEN, saved.getValue().getStatus());
        assertNull(saved.getValue().getReporterName(), "a blank name is stored as null");
        ArgumentCaptor<StatusChange> history = ArgumentCaptor.forClass(StatusChange.class);
        verify(issues).saveStatusChange(history.capture());
        assertNull(history.getValue().getFromStatus());
        assertNull(history.getValue().getChangedBy(), "reported by a resident, not a user");
    }

    @Test
    void reportDrawsANewCodeWhenTheFirstOneIsTaken() {
        when(categories.findById(1L)).thenReturn(Optional.of(lighting));
        when(codes.next()).thenReturn("CR-TAKE-N000", "CR-FREE-0000");
        when(issues.existsByTrackingCode("CR-TAKE-N000")).thenReturn(true);

        assertEquals("CR-FREE-0000", service.report(validForm()));
    }

    @Test
    void reportIntoAnInactiveCategoryIsRefused() {
        lighting.setActive(false);
        when(categories.findById(1L)).thenReturn(Optional.of(lighting));

        InvalidInputException e = assertThrows(InvalidInputException.class, () -> service.report(validForm()));
        assertEquals("categoryId", e.getField());
        verify(issues, never()).save(any());
    }

    @Test
    void trackingPageAsksForPublicCommentsOnlyAndHidesStaffNames() {
        Issue issue = issue(5, lighting);
        when(issues.findByTrackingCode("CR-TEST-5")).thenReturn(Optional.of(issue));
        when(issues.findHistory(5L)).thenReturn(List.of(
                new StatusChange(issue, null, IssueStatus.OPEN, null, "Reported", NOW),
                new StatusChange(issue, IssueStatus.OPEN, IssueStatus.CLAIMED, tech1, "Claimed", NOW)));

        TrackingDto page = service.track("  cr-test-5 ");

        verify(issues).findComments(5L, false);
        assertEquals("Repair team", page.history().get(1).by());
        assertEquals(IssueStatus.OPEN, page.issue().status());
    }

    @Test
    void unknownTicketCodeIsNotFound() {
        when(issues.findByTrackingCode(anyString())).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.track("CR-NOPE-NOPE"));
    }

    // ------------------------------------------------------------ claim

    @Test
    void wonClaimRecordsTheClaimInTheHistory() {
        currentUser.login(tech1);
        Issue issue = issue(5, lighting);
        when(issues.claim(5L, 10L, NOW)).thenReturn(1);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));

        service.claim(5L);

        ArgumentCaptor<StatusChange> history = ArgumentCaptor.forClass(StatusChange.class);
        verify(issues).saveStatusChange(history.capture());
        assertEquals(IssueStatus.CLAIMED, history.getValue().getToStatus());
        assertEquals(tech1, history.getValue().getChangedBy());
    }

    @Test
    void lostClaimSaysWhoWonAndWritesNothing() {
        currentUser.login(tech2);
        Issue issue = issue(5, lighting);
        issue.setClaimedBy(tech1, NOW);
        issue.setStatus(IssueStatus.CLAIMED);
        when(issues.claim(5L, 11L, NOW)).thenReturn(0);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));

        IssueAlreadyClaimedException e = assertThrows(IssueAlreadyClaimedException.class, () -> service.claim(5L));

        assertTrue(e.getMessage().contains(tech1.getFullName()));
        verify(issues, never()).saveStatusChange(any());
    }

    @Test
    void claimOfAnIssueThatIsNotOpenIsAnInvalidMove() {
        currentUser.login(tech1);
        Issue issue = issue(5, lighting);
        issue.setStatus(IssueStatus.REJECTED);
        when(issues.claim(5L, 10L, NOW)).thenReturn(0);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));

        assertThrows(InvalidStatusChangeException.class, () -> service.claim(5L));
    }

    @Test
    void claimOfAMissingIssueIsNotFound() {
        currentUser.login(tech1);
        when(issues.claim(99L, 10L, NOW)).thenReturn(0);
        when(issues.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.claim(99L));
    }

    @Test
    void anonymousUserCannotClaim() {
        assertThrows(NotAuthenticatedException.class, () -> service.claim(5L));
        verify(issues, never()).claim(any(), any(), any());
    }

    // ------------------------------------------------------------ status changes

    private Issue heldBy(User holder, IssueStatus status) {
        Issue issue = issue(5, lighting);
        issue.setClaimedBy(holder, NOW);
        issue.setStatus(status);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));
        return issue;
    }

    @Test
    void holderMovesTheIssueForward() {
        currentUser.login(tech1);
        Issue issue = heldBy(tech1, IssueStatus.CLAIMED);

        service.changeStatus(5L, IssueStatus.IN_PROGRESS, 0L, "On my way");

        assertEquals(IssueStatus.IN_PROGRESS, issue.getStatus());
        verify(issues).saveStatusChange(any());
        verify(issues).flush();
    }

    @Test
    void technicianCannotChangeSomeoneElsesIssue() {
        currentUser.login(tech2);
        heldBy(tech1, IssueStatus.CLAIMED);

        assertThrows(AccessDeniedException.class,
                () -> service.changeStatus(5L, IssueStatus.IN_PROGRESS, null, null));
        verify(issues, never()).saveStatusChange(any());
    }

    @Test
    void skippingAStepIsRefused() {
        currentUser.login(tech1);
        heldBy(tech1, IssueStatus.CLAIMED);

        assertThrows(InvalidStatusChangeException.class,
                () -> service.changeStatus(5L, IssueStatus.CLOSED, null, null));
    }

    @Test
    void technicianCannotRejectButAdminCan() {
        Issue issue = issue(5, lighting);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));

        currentUser.login(tech1);
        assertThrows(AccessDeniedException.class, () -> service.changeStatus(5L, IssueStatus.REJECTED, null, null));

        currentUser.login(admin);
        service.changeStatus(5L, IssueStatus.REJECTED, null, "Duplicate");
        assertEquals(IssueStatus.REJECTED, issue.getStatus());
    }

    @Test
    void aPageShowingAnOldVersionCannotOverwriteANewerChange() {
        currentUser.login(tech1);
        Issue issue = heldBy(tech1, IssueStatus.CLAIMED);
        com.communityrepair.testsupport.TestData.set(issue, "version", 3L);

        assertThrows(ConcurrentChangeException.class,
                () -> service.changeStatus(5L, IssueStatus.IN_PROGRESS, 2L, null));
        assertEquals(IssueStatus.CLAIMED, issue.getStatus());
    }

    @Test
    void optimisticLockFailureAtFlushBecomesAConflict() {
        currentUser.login(tech1);
        heldBy(tech1, IssueStatus.CLAIMED);
        doThrow(new OptimisticLockException()).when(issues).flush();

        assertThrows(ConcurrentChangeException.class,
                () -> service.changeStatus(5L, IssueStatus.IN_PROGRESS, null, null));
    }

    // ------------------------------------------------------------ admin actions and comments

    @Test
    void technicianCannotAssignOrRelease() {
        currentUser.login(tech1);

        assertThrows(AccessDeniedException.class, () -> service.assign(5L, 11L, null));
        assertThrows(AccessDeniedException.class, () -> service.release(5L, null));
        verify(issues, never()).findById(any());
    }

    @Test
    void adminAssignsAnOpenIssueToATechnician() {
        currentUser.login(admin);
        Issue issue = issue(5, lighting);
        when(issues.findById(5L)).thenReturn(Optional.of(issue));

        service.assign(5L, 11L, null);

        assertEquals(tech2, issue.getClaimedBy());
        assertEquals(IssueStatus.CLAIMED, issue.getStatus());
    }

    @Test
    void anIssueCannotBeAssignedToAnAdmin() {
        currentUser.login(admin);
        when(issues.findById(5L)).thenReturn(Optional.of(issue(5, lighting)));

        InvalidInputException e = assertThrows(InvalidInputException.class, () -> service.assign(5L, 20L, null));
        assertEquals("technicianId", e.getField());
    }

    @Test
    void adminReleasesAHeldIssueBackToOpen() {
        currentUser.login(admin);
        Issue issue = heldBy(tech1, IssueStatus.IN_PROGRESS);

        service.release(5L, null);

        assertNull(issue.getClaimedBy());
        assertNull(issue.getClaimedAt());
        assertEquals(IssueStatus.OPEN, issue.getStatus());
    }

    @Test
    void onlyTheHolderOrAnAdminMayComment() {
        heldBy(tech1, IssueStatus.CLAIMED);

        currentUser.login(tech2);
        assertThrows(AccessDeniedException.class, () -> service.addComment(5L, "Hello", false));

        currentUser.login(tech1);
        when(issues.saveComment(any())).thenAnswer(call -> call.getArgument(0));
        CommentDto created = service.addComment(5L, "  Part ordered  ", true);
        assertEquals("Part ordered", created.body());
        assertTrue(created.internal());
        assertEquals(tech1.getFullName(), created.author());
    }

    @Test
    void detailShowsOnlyTheActionsTheUserMayUse() {
        heldBy(tech1, IssueStatus.CLAIMED);

        currentUser.login(tech2);
        IssueDetailDto forOther = service.detail(5L);
        assertTrue(forOther.nextStatuses().isEmpty());
        assertFalse(forOther.canComment());
        assertFalse(forOther.canRelease());

        currentUser.login(tech1);
        IssueDetailDto forHolder = service.detail(5L);
        assertEquals(List.of(IssueStatus.IN_PROGRESS), forHolder.nextStatuses());
        assertTrue(forHolder.canComment());

        currentUser.login(admin);
        assertTrue(service.detail(5L).canRelease());
    }

    @Test
    void publicStatsGroupTheStatusesAndLeaveOutRejectedReports() {
        when(issues.countByStatus()).thenReturn(java.util.Map.of(
                IssueStatus.OPEN, 4L, IssueStatus.CLAIMED, 1L, IssueStatus.IN_PROGRESS, 2L,
                IssueStatus.CLOSED, 5L, IssueStatus.REJECTED, 9L));

        assertEquals(new com.communityrepair.dto.PublicStatsDto(4, 3, 5), service.publicStats());
    }
}
