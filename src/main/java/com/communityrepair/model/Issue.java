package com.communityrepair.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * A repair request reported by a resident.
 *
 * Claiming does NOT go through {@link #setClaimedBy(User)}: it is one conditional UPDATE in
 * IssueRepository#claim, so two technicians can never both win (design note, section 5).
 * {@link #version} protects the other edits (status changes, assignment) with optimistic locking.
 */
@Entity
@Table(name = "issue", indexes = @Index(name = "idx_issue_status_category", columnList = "status, category_id"))
public class Issue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The resident's only key to the request. Random, so it cannot be guessed by counting. */
    @Column(name = "tracking_code", nullable = false, unique = true, length = 20)
    private String trackingCode;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(nullable = false, length = 200)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Priority priority;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private IssueStatus status = IssueStatus.OPEN;

    /** Private: shown to staff only, never in a public page or DTO. */
    @Column(name = "reporter_name", length = 100)
    private String reporterName;

    /** Private: shown to staff only, never in a public page or DTO. */
    @Column(name = "reporter_contact", length = 120)
    private String reporterContact;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "claimed_at")
    private Instant claimedAt;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    /** NULL while nobody holds the issue. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claimed_by")
    private User claimedBy;

    @Version
    @Column(nullable = false)
    private long version;

    /** One-to-many side of StatusChange.issue (the inverse, many-to-one side owns the foreign key). */
    @OneToMany(mappedBy = "issue")
    @OrderBy("changedAt ASC, id ASC")
    private List<StatusChange> statusChanges = new ArrayList<>();

    @OneToMany(mappedBy = "issue")
    @OrderBy("createdAt ASC, id ASC")
    private List<Comment> comments = new ArrayList<>();

    protected Issue() {
        // for JPA
    }

    public Issue(String trackingCode, String title, String description, String location, Priority priority,
                 Category category, String reporterName, String reporterContact, Instant now) {
        this.trackingCode = trackingCode;
        this.title = title;
        this.description = description;
        this.location = location;
        this.priority = priority;
        this.category = category;
        this.reporterName = reporterName;
        this.reporterContact = reporterContact;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public String getTrackingCode() {
        return trackingCode;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getLocation() {
        return location;
    }

    public Priority getPriority() {
        return priority;
    }

    public IssueStatus getStatus() {
        return status;
    }

    public void setStatus(IssueStatus status) {
        this.status = status;
    }

    public String getReporterName() {
        return reporterName;
    }

    public String getReporterContact() {
        return reporterContact;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Instant getClaimedAt() {
        return claimedAt;
    }

    public Category getCategory() {
        return category;
    }

    public User getClaimedBy() {
        return claimedBy;
    }

    /** Used by an admin's assign / release only. A technician's claim is the conditional update. */
    public void setClaimedBy(User claimedBy, Instant when) {
        this.claimedBy = claimedBy;
        this.claimedAt = claimedBy == null ? null : when;
    }

    public long getVersion() {
        return version;
    }

    public List<StatusChange> getStatusChanges() {
        return statusChanges;
    }

    public List<Comment> getComments() {
        return comments;
    }
}
