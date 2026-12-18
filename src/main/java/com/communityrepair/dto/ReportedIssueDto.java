package com.communityrepair.dto;

/** Answer to POST /api/issues: the ticket code the resident keeps, and where to follow the request. */
public record ReportedIssueDto(String trackingCode, String trackUrl) {
}
