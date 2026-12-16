package com.communityrepair.dto;

import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;

import java.time.Instant;

/**
 * What anybody may see about an issue. No id, no ticket code, no reporter name or contact:
 * those stay in {@link StaffIssueDto}.
 */
public record PublicIssueDto(String title, String category, String location, Priority priority,
                             IssueStatus status, String reportedAt, String age) {

    public static PublicIssueDto from(Issue issue, Instant now) {
        return new PublicIssueDto(issue.getTitle(), issue.getCategory().getName(), issue.getLocation(),
                issue.getPriority(), issue.getStatus(), Times.format(issue.getCreatedAt()),
                Times.age(issue.getCreatedAt(), now));
    }
}
