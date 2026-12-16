package com.communityrepair.dto;

import java.util.List;

/** The resident's tracking page: public data, public history, public comments only. */
public record TrackingDto(String trackingCode, PublicIssueDto issue, List<HistoryEntryDto> history,
                          List<CommentDto> comments) {
}
