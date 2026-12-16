package com.communityrepair.model;

/** How urgent a repair is. Declared from the least to the most urgent. */
public enum Priority {
    LOW("Low"),
    MEDIUM("Medium"),
    HIGH("High"),
    URGENT("Urgent");

    private final String label;

    Priority(String label) {
        this.label = label;
    }

    /** Text for the pages, read in JSP as ${priority.label}. */
    public String getLabel() {
        return label;
    }
}
