package com.communityrepair.dto;

import com.communityrepair.model.IssueStatus;

import java.util.List;

/**
 * The staff detail page. The flags say which buttons to show; they are a convenience for the page only.
 * IssueService checks every action again when it is submitted.
 */
public record IssueDetailDto(StaffIssueDto issue, List<HistoryEntryDto> history, List<CommentDto> comments,
                             List<IssueStatus> nextStatuses, boolean canComment, boolean canRelease,
                             boolean canAssign) {
}
