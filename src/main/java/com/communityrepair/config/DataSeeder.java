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
 * Fills an empty database with the default categories, the test accounts listed in the README and a few
 * demo issues.
 *
 * Why @Singleton @Startup: this must run exactly once, when the application starts, before the first
 * request. A @Singleton gives one instance per application and @Startup creates it at deployment.
 *
 * Each part only runs when its table is empty, and the whole seeding can be switched off with the
 * environment variable REPAIR_SEED_DEMO_DATA=false (production, see PRODUCTION_CHECKLIST.md).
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

    @PostConstruct
    void seed() {
        if ("false".equalsIgnoreCase(System.getenv("REPAIR_SEED_DEMO_DATA"))) {
            LOG.info("Demo data seeding disabled by REPAIR_SEED_DEMO_DATA=false");
            return;
        }
        if (categories.count() == 0) {
            categories.save(new Category("Plumbing", "Leaks, blocked drains, broken taps"));
            categories.save(new Category("Electricity", "Power cuts, damaged sockets and cables"));
            categories.save(new Category("Street lighting", "Street lamps that are off or flickering"));
            categories.save(new Category("Roads and pavements", "Potholes, broken pavements, missing signs"));
            categories.save(new Category("Waste and cleanliness", "Overflowing bins, illegal dumping"));
        }
        if (users.count() == 0) {
            // Obviously test credentials, documented in the README. Change or disable them in production.
            users.save(new User("admin", hasher.hash("admin-test-pass"), "Test Administrator", Role.ADMIN));
            users.save(new User("tech1", hasher.hash("tech1-test-pass"), "Test Technician One", Role.TECHNICIAN));
            users.save(new User("tech2", hasher.hash("tech2-test-pass"), "Test Technician Two", Role.TECHNICIAN));
            LOG.info("Seeded demo data: 5 categories, 1 admin, 2 technicians");
        }
        if (issues.count() == 0) {
            seedIssues();
        }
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
