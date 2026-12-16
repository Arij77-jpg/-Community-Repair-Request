package com.communityrepair.dto;

import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.StatusChange;

/** One line of an issue's history. */
public record HistoryEntryDto(IssueStatus fromStatus, IssueStatus toStatus, String changedAt, String by,
                              String note) {

    /** Staff view: the name of the person who made the change. */
    public static HistoryEntryDto forStaff(StatusChange change) {
        String by = change.getChangedBy() == null ? "Resident" : change.getChangedBy().getFullName();
        return new HistoryEntryDto(change.getFromStatus(), change.getToStatus(),
                Times.format(change.getChangedAt()), by, change.getNote());
    }

    /** Resident view: staff names are not published, only "Repair team". */
    public static HistoryEntryDto forPublic(StatusChange change) {
        String by = change.getChangedBy() == null ? "You" : "Repair team";
        return new HistoryEntryDto(change.getFromStatus(), change.getToStatus(),
                Times.format(change.getChangedAt()), by, change.getNote());
    }
}
