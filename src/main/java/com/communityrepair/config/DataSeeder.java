package com.communityrepair.config;

import com.communityrepair.model.Category;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import com.communityrepair.repository.CategoryRepository;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.PasswordHasher;
import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.inject.Inject;

import java.util.logging.Logger;

/**
 * Fills an empty database with the default categories and the test accounts listed in the README.
 *
 * Why @Singleton @Startup: this must run exactly once, when the application starts, before the first
 * request. A @Singleton gives one instance per application and @Startup creates it at deployment.
 *
 * It only runs when the database has no users, and it can be switched off with the environment
 * variable REPAIR_SEED_DEMO_DATA=false (production, see PRODUCTION_CHECKLIST.md).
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
    PasswordHasher hasher;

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
    }
}
