package com.communityrepair.testsupport;

import com.communityrepair.model.Category;
import com.communityrepair.model.Issue;
import com.communityrepair.model.Priority;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;

import java.lang.reflect.Field;
import java.time.Instant;

/** Builds entities for unit tests. Ids are normally set by the database, so tests set them by reflection. */
public final class TestData {

    public static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");

    private TestData() {
    }

    public static User user(long id, String username, Role role) {
        return withId(new User(username, "$2a$12$hash", "Name of " + username, role), id);
    }

    public static Category category(long id, String name) {
        return withId(new Category(name, null), id);
    }

    public static Issue issue(long id, Category category) {
        return withId(new Issue("CR-TEST-" + id, "Lamp off", "The lamp is off", "Main street", Priority.HIGH,
                category, "Resident name", "resident@example.org", NOW.minusSeconds(3600)), id);
    }

    public static <T> T withId(T entity, long id) {
        set(entity, "id", id);
        return entity;
    }

    public static void set(Object target, String fieldName, Object value) {
        try {
            Field field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}
