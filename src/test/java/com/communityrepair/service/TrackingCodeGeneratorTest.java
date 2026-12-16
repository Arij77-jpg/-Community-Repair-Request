package com.communityrepair.service;

import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Protects the ticket code format: CR-XXXX-XXXX, no confusable characters, and no obvious repeats. */
class TrackingCodeGeneratorTest {

    private final TrackingCodeGenerator generator = new TrackingCodeGenerator();

    @Test
    void codesHaveTheExpectedFormatWithoutConfusableCharacters() {
        for (int i = 0; i < 1000; i++) {
            String code = generator.next();
            assertTrue(code.matches("CR-[A-Z2-9]{4}-[A-Z2-9]{4}"), code);
            assertTrue(code.substring(3).chars().noneMatch(c -> "01OIL".indexOf(c) >= 0), code);
        }
    }

    @Test
    void codesDoNotRepeatInPractice() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 10_000; i++) {
            seen.add(generator.next());
        }
        assertEquals(10_000, seen.size());
    }

    @Test
    void normalizeAcceptsLowerCaseAndSpaces() {
        assertEquals("CR-7K4M-9QX2", TrackingCodeGenerator.normalize("  cr-7k4m-9qx2 "));
        assertEquals("", TrackingCodeGenerator.normalize(null));
    }
}
