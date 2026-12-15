package com.communityrepair.security;

import jakarta.enterprise.context.ApplicationScoped;
import org.mindrot.jbcrypt.BCrypt;

/** BCrypt hashing. Stateless and thread-safe, so one instance serves the whole application. */
@ApplicationScoped
public class PasswordHasher {

    /** Work factor: 2^12 rounds. The production checklist asks for at least 10. */
    public static final int COST = 12;

    public String hash(String rawPassword) {
        return BCrypt.hashpw(rawPassword, BCrypt.gensalt(COST));
    }

    public boolean matches(String rawPassword, String hash) {
        if (rawPassword == null || hash == null) {
            return false;
        }
        try {
            return BCrypt.checkpw(rawPassword, hash);
        } catch (IllegalArgumentException malformedHash) {
            return false;
        }
    }
}
