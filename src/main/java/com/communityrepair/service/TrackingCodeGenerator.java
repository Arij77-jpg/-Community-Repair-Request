package com.communityrepair.service;

import jakarta.enterprise.context.ApplicationScoped;

import java.security.SecureRandom;

/**
 * Ticket codes such as CR-7K4M-9QX2. SecureRandom, not the database id, so codes cannot be guessed by
 * counting. The alphabet leaves out 0/O and 1/I/L, which residents confuse when they type a code.
 * 31^8 (about 850 billion) possible codes; the unique constraint on issue.tracking_code is the safety net.
 */
@ApplicationScoped
public class TrackingCodeGenerator {

    static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    private static final SecureRandom RANDOM = new SecureRandom();

    public String next() {
        StringBuilder code = new StringBuilder("CR-");
        for (int i = 0; i < 8; i++) {
            if (i == 4) {
                code.append('-');
            }
            code.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    /** Upper case, no spaces: "cr-7k4m-9qx2 " is found as "CR-7K4M-9QX2". */
    public static String normalize(String code) {
        return code == null ? "" : code.strip().toUpperCase(java.util.Locale.ROOT);
    }
}
