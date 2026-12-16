package com.communityrepair.dto;

import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.User;

import java.time.Instant;

/** An issue as technicians and admins see it, private fields included. */
public record StaffIssueDto(Long id, String trackingCode, String title, String description, String category,
                            String location, Priority priority, IssueStatus status, String reporterName,
                            String reporterContact, Long claimedById, String claimedByName, String reportedAt,
                            String age, String claimedAt, long version, boolean claimable) {

    public static StaffIssueDto from(Issue issue, Instant now) {
        User holder = issue.getClaimedBy();
        return new StaffIssueDto(issue.getId(), issue.getTrackingCode(), issue.getTitle(), issue.getDescription(),
                issue.getCategory().getName(), issue.getLocation(), issue.getPriority(), issue.getStatus(),
                issue.getReporterName(), issue.getReporterContact(),
                holder == null ? null : holder.getId(), holder == null ? null : holder.getFullName(),
                Times.format(issue.getCreatedAt()), Times.age(issue.getCreatedAt(), now),
                Times.format(issue.getClaimedAt()), issue.getVersion(),
                holder == null && issue.getStatus() == IssueStatus.OPEN);
    }
}
