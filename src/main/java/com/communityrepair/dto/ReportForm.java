package com.communityrepair.dto;

import com.communityrepair.model.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The public report form (or the JSON body of POST /api/issues).
 * Bean Validation checks the format at the boundary; IssueService checks that the category exists and is active.
 */
public class ReportForm {

    @NotNull(message = "Choose a category.")
    private Long categoryId;

    @NotBlank(message = "Give the problem a short title.")
    @Size(max = 120, message = "The title must be at most 120 characters.")
    private String title;

    @NotBlank(message = "Describe the problem.")
    @Size(max = 2000, message = "The description must be at most 2000 characters.")
    private String description;

    @NotBlank(message = "Say where the problem is.")
    @Size(max = 200, message = "The location must be at most 200 characters.")
    private String location;

    @NotNull(message = "Choose a priority.")
    private Priority priority;

    @Size(max = 100, message = "Your name must be at most 100 characters.")
    private String reporterName;

    @Size(max = 120, message = "The contact must be at most 120 characters.")
    private String reporterContact;

    public ReportForm() {
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public Priority getPriority() {
        return priority;
    }

    public void setPriority(Priority priority) {
        this.priority = priority;
    }

    public String getReporterName() {
        return reporterName;
    }

    public void setReporterName(String reporterName) {
        this.reporterName = reporterName;
    }

    public String getReporterContact() {
        return reporterContact;
    }

    public void setReporterContact(String reporterContact) {
        this.reporterContact = reporterContact;
    }
}
