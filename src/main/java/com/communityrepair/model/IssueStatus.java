package com.communityrepair.model;

/**
 * The life of an issue. Which moves are allowed, and for whom, is decided in one place: IssueService.
 *
 * OPEN -claim-> CLAIMED -> IN_PROGRESS -> RESOLVED -> CLOSED
 * OPEN -reject (admin)-> REJECTED;  CLAIMED / IN_PROGRESS -release (admin)-> OPEN
 */
public enum IssueStatus {
    OPEN("Open"),
    CLAIMED("Claimed"),
    IN_PROGRESS("In progress"),
    RESOLVED("Resolved"),
    CLOSED("Closed"),
    REJECTED("Rejected");

    private final String label;

    IssueStatus(String label) {
        this.label = label;
    }

    /** Text for the pages, read in JSP as ${status.label}. */
    public String getLabel() {
        return label;
    }
}
