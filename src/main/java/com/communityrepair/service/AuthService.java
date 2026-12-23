package com.communityrepair.service;

import com.communityrepair.model.User;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.PasswordHasher;
import jakarta.ejb.Stateless;
import jakarta.inject.Inject;
import org.mindrot.jbcrypt.BCrypt;

import java.util.Optional;
import java.util.UUID;

/** Checks a username and password. Knows nothing about HTTP or sessions. */
@Stateless
public class AuthService {

    /**
     * A valid BCrypt hash of a random value. When the username does not exist we still check the
     * password against it, so the answer takes the same time and does not reveal which usernames exist.
     */
    private static final String DUMMY_HASH =
            BCrypt.hashpw(UUID.randomUUID().toString(), BCrypt.gensalt(PasswordHasher.COST));

    @Inject
    UserRepository users;

    @Inject
    PasswordHasher hasher;

    /** Returns the user only if the username exists, the account is active and the password matches. */
    public Optional<User> authenticate(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.isEmpty()) {
            return Optional.empty();
        }
        Optional<User> found = users.findByUsername(username.trim());
        if (found.isEmpty()) {
            hasher.matches(password, DUMMY_HASH);
            return Optional.empty();
        }
        User user = found.get();
        if (!hasher.matches(password, user.getPasswordHash()) || !user.isActive()) {
            return Optional.empty();
        }
        return Optional.of(user);
    }

    /** Is this account still allowed in? Asked on every logged-in request by ActiveAccountFilter. */
    public boolean isActive(Long userId) {
        return users.findById(userId).map(User::isActive).orElse(false);
    }
}
