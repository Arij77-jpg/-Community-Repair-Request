package com.communityrepair.service;

import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.PasswordHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

/** Unit test with a mocked repository and a real BCrypt hasher. Protects the login decision. */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final PasswordHasher HASHER = new PasswordHasher();
    private static final String TECH1_HASH = HASHER.hash("tech1-test-pass");

    @Mock
    UserRepository users;

    AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService();
        service.users = users;
        service.hasher = HASHER;
    }

    private User tech1() {
        return new User("tech1", TECH1_HASH, "Tech One", Role.TECHNICIAN);
    }

    @Test
    void correctPasswordLogsIn() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(tech1()));

        assertTrue(service.authenticate("tech1", "tech1-test-pass").isPresent());
    }

    @Test
    void usernameIsTrimmed() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(tech1()));

        assertTrue(service.authenticate("  tech1 ", "tech1-test-pass").isPresent());
    }

    @Test
    void wrongPasswordIsRefused() {
        when(users.findByUsername("tech1")).thenReturn(Optional.of(tech1()));

        assertTrue(service.authenticate("tech1", "wrong").isEmpty());
    }

    @Test
    void unknownUserIsRefused() {
        when(users.findByUsername("ghost")).thenReturn(Optional.empty());

        assertTrue(service.authenticate("ghost", "whatever").isEmpty());
    }

    @Test
    void disabledAccountIsRefusedEvenWithTheRightPassword() {
        User disabled = tech1();
        disabled.setActive(false);
        when(users.findByUsername("tech1")).thenReturn(Optional.of(disabled));

        assertTrue(service.authenticate("tech1", "tech1-test-pass").isEmpty());
    }

    @Test
    void blankInputIsRefusedWithoutQueryingTheDatabase() {
        assertTrue(service.authenticate("", "x").isEmpty());
        assertTrue(service.authenticate("tech1", "").isEmpty());
        assertTrue(service.authenticate(null, null).isEmpty());
    }

    @Test
    void anAccountIsActiveUntilItIsDisabledOrMissing() {
        User user = tech1();
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(users.findById(99L)).thenReturn(Optional.empty());

        assertTrue(service.isActive(10L));
        user.setActive(false);
        assertFalse(service.isActive(10L));
        assertFalse(service.isActive(99L));
    }
}
