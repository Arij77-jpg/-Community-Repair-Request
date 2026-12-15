package com.communityrepair.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Protects the password storage: BCrypt, cost of at least 10, salted. */
class PasswordHasherTest {

    private final PasswordHasher hasher = new PasswordHasher();

    @Test
    void hashIsBcryptWithCostAtLeastTen() {
        String hash = hasher.hash("secret");

        assertTrue(hash.startsWith("$2a$"), "BCrypt hash expected");
        int cost = Integer.parseInt(hash.substring(4, 6));
        assertTrue(cost >= 10, "BCrypt cost must be at least 10, was " + cost);
    }

    @Test
    void samePasswordGivesDifferentHashesBecauseOfTheSalt() {
        assertNotEquals(hasher.hash("secret"), hasher.hash("secret"));
    }

    @Test
    void matchesOnlyTheRightPassword() {
        String hash = hasher.hash("secret");

        assertTrue(hasher.matches("secret", hash));
        assertFalse(hasher.matches("Secret", hash));
        assertFalse(hasher.matches(null, hash));
        assertFalse(hasher.matches("secret", "not-a-bcrypt-hash"));
    }
}
