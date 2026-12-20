package com.communityrepair.config;

import com.communityrepair.model.Category;
import com.communityrepair.model.Issue;
import com.communityrepair.model.IssueStatus;
import com.communityrepair.model.Priority;
import com.communityrepair.model.Role;
import com.communityrepair.model.StatusChange;
import com.communityrepair.model.User;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.repository.IssueRepository;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.PasswordHasher;
import com.communityrepair.service.TrackingCodeGenerator;
import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.inject.Inject;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.logging.Logger;

/**
 * Fills an empty database when the application starts.
 *
 *   - The five default categories: always, when the category table is empty (reference data, not test data).
 *   - The first administrator, in production: when the user table is empty and REPAIR_ADMIN_PASSWORD is set
 *     (and REPAIR_ADMIN_USERNAME, default "admin"). The password comes from the server environment, never
 *     from the source, and must be at least 12 characters.
 *   - The demo data (test accounts listed in the README and four demo issues): only when
 *     REPAIR_SEED_DEMO_DATA is not "false". Production sets it to false.
 *
 * Why @Singleton @Startup: this must run exactly once, when the application starts, before the first
 * request. A @Singleton gives one instance per application and @Startup creates it at deployment.
 *
 * Each part only runs when its table is empty, so a restart never duplicates anything.
 */
@Singleton
@Startup
@TransactionAttribute(TransactionAttributeType.REQUIRED)
public class DataSeeder {

    private static final Logger LOG = Logger.getLogger(DataSeeder.class.getName());

    @Inject
    UserRepository users;

    @Inject
    CategoryRepository categories;

    @Inject
    IssueRepository issues;

    @Inject
    PasswordHasher hasher;

    @Inject
    TrackingCodeGenerator codes;

    static final int MIN_ADMIN_PASSWORD = 12;

    @PostConstruct
    void seed() {
        boolean demo = !"false".equalsIgnoreCase(System.getenv("REPAIR_SEED_DEMO_DATA"));
        if (categories.count() == 0) {
            categories.save(new Category("Plumbing", "Leaks, blocked drains, broken taps"));
            categories.save(new Category("Electricity", "Power cuts, damaged sockets and cables"));
            categories.save(new Category("Street lighting", "Street lamps that are off or flickering"));
            categories.save(new Category("Roads and pavements", "Potholes, broken pavements, missing signs"));
            categories.save(new Category("Waste and cleanliness", "Overflowing bins, illegal dumping"));
            LOG.info("Seeded the 5 default categories");
        }
        if (users.count() == 0) {
            seedFirstAdmin(System.getenv("REPAIR_ADMIN_USERNAME"), System.getenv("REPAIR_ADMIN_PASSWORD"));
        }
        if (!demo) {
            LOG.info("Demo data disabled by REPAIR_SEED_DEMO_DATA=false");
            return;
        }
        if (users.count() == 0) {
            // Obviously test credentials, documented in the README. Never created in production (demo=false).
            users.save(new User("admin", hasher.hash("admin-test-pass"), "Test Administrator", Role.ADMIN));
            users.save(new User("tech1", hasher.hash("tech1-test-pass"), "Test Technician One", Role.TECHNICIAN));
            users.save(new User("tech2", hasher.hash("tech2-test-pass"), "Test Technician Two", Role.TECHNICIAN));
            LOG.info("Seeded the demo accounts: 1 admin, 2 technicians");
        }
        if (issues.count() == 0) {
            seedIssues();
        }
    }

    /** Production: the first admin, from the environment. Nothing is logged about the password itself. */
    private void seedFirstAdmin(String username, String password) {
        if (password == null || password.isEmpty()) {
            return;
        }
        if (password.length() < MIN_ADMIN_PASSWORD) {
            LOG.severe("REPAIR_ADMIN_PASSWORD is shorter than " + MIN_ADMIN_PASSWORD + " characters: no admin created");
            return;
        }
        String name = username == null || username.isBlank() ? "admin" : username.strip();
        users.save(new User(name, hasher.hash(password), "Administrator", Role.ADMIN));
        LOG.info("Created the first administrator \"" + name + "\" from REPAIR_ADMIN_USERNAME / REPAIR_ADMIN_PASSWORD");
    }

    /** A few open issues of different ages and priorities, so the lists are not empty in a demo. */
    private void seedIssues() {
        List<Category> all = categories.findActive();
        Category lighting = byName(all, "Street lighting");
        Category roads = byName(all, "Roads and pavements");
        Category plumbing = byName(all, "Plumbing");
        Category waste = byName(all, "Waste and cleanliness");
        if (lighting == null || roads == null || plumbing == null || waste == null) {
            return; // categories were renamed: no demo issues
        }
        Instant now = Instant.now();
        demoIssue("Street lamp off", "The lamp in front of number 14 has been off for a week. The street is very dark at night.",
                "14 Rue des Oliviers", Priority.HIGH, lighting, now.minus(Duration.ofDays(3)));
        demoIssue("Deep pothole", "A deep pothole in the middle of the road. Cars swerve to avoid it.",
                "Avenue Habib Bourguiba, near the bakery", Priority.URGENT, roads, now.minus(Duration.ofHours(20)));
        demoIssue("Leaking public tap", "The tap in the small garden drips day and night.",
                "Jardin des Jasmins", Priority.LOW, plumbing, now.minus(Duration.ofDays(6)));
        demoIssue("Overflowing bins", "The three bins at the corner have not been emptied this week.",
                "Corner of Rue de Marseille and Rue de Rome", Priority.MEDIUM, waste, now.minus(Duration.ofHours(5)));
        LOG.info("Seeded 4 demo issues");
    }

    private void demoIssue(String title, String description, String location, Priority priority, Category category,
                           Instant reportedAt) {
        Issue issue = new Issue(codes.next(), title, description, location, priority, category,
                "Demo resident", null, reportedAt);
        issues.save(issue);
        issues.saveStatusChange(new StatusChange(issue, null, IssueStatus.OPEN, null, "Reported", reportedAt));
    }

    private static Category byName(List<Category> categories, String name) {
        return categories.stream().filter(c -> c.getName().equals(name)).findFirst().orElse(null);
    }
}
