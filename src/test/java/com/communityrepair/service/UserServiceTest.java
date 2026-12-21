package com.communityrepair.service;

import com.communityrepair.dto.AccountDto;
import com.communityrepair.dto.AccountForm;
import com.communityrepair.dto.PasswordForm;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.CurrentUser;
import com.communityrepair.security.PasswordHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static com.communityrepair.testsupport.TestData.user;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Protects account management: admin only, technicians only, a taken username refused (any case), the
 * password stored as a BCrypt hash, and an admin who cannot lock themself out.
 */
@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    UserRepository users;

    private final CurrentUser currentUser = new CurrentUser();
    private final PasswordHasher hasher = new PasswordHasher();
    private final User admin = user(20, "admin", Role.ADMIN);
    private final User tech1 = user(10, "tech1", Role.TECHNICIAN);
    private UserService service;

    @BeforeEach
    void wire() {
        service = new UserService();
        service.users = users;
        service.hasher = hasher;
        service.currentUser = currentUser;
    }

    @Test
    void adminCreatesATechnicianWithAHashedPassword() {
        currentUser.login(admin);
        when(users.existsByUsername("tech3")).thenReturn(false);
        when(users.save(any())).thenAnswer(call -> call.getArgument(0));

        AccountDto created = service.createTechnician(new AccountForm(" tech3 ", " Tech Three ", "a-long-password"));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(users).save(saved.capture());
        assertEquals("tech3", created.username());
        assertEquals("Tech Three", created.fullName());
        assertEquals(Role.TECHNICIAN, created.role());
        assertTrue(created.active());
        assertNotEquals("a-long-password", saved.getValue().getPasswordHash());
        assertTrue(hasher.matches("a-long-password", saved.getValue().getPasswordHash()));
    }

    @Test
    void aTakenUsernameIsRefused() {
        currentUser.login(admin);
        when(users.existsByUsername("tech1")).thenReturn(true);

        assertThrows(AlreadyExistsException.class,
                () -> service.createTechnician(new AccountForm("tech1", "Someone", "a-long-password")));
        verify(users, never()).save(any());
    }

    @Test
    void aTechnicianCannotManageAccounts() {
        currentUser.login(tech1);

        assertThrows(AccessDeniedException.class, () -> service.listAccounts());
        assertThrows(AccessDeniedException.class,
                () -> service.createTechnician(new AccountForm("tech9", "X", "a-long-password")));
        assertThrows(AccessDeniedException.class, () -> service.setActive(10L, false));
    }

    @Test
    void adminDisablesAndEnablesAnAccount() {
        currentUser.login(admin);
        when(users.findById(10L)).thenReturn(Optional.of(tech1));

        service.setActive(10L, false);
        assertFalse(tech1.isActive());

        service.setActive(10L, true);
        assertTrue(tech1.isActive());
    }

    @Test
    void adminCannotDisableThemself() {
        currentUser.login(admin);
        when(users.findById(20L)).thenReturn(Optional.of(admin));

        assertThrows(InvalidInputException.class, () -> service.setActive(20L, false));
        assertTrue(admin.isActive());
    }

    @Test
    void unknownAccountIs404() {
        currentUser.login(admin);
        when(users.findById(99L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> service.setActive(99L, false));
    }

    @Test
    void aUserChangesTheirOwnPassword() {
        User me = withPassword(tech1, "the-old-password");
        currentUser.login(me);
        when(users.findById(10L)).thenReturn(Optional.of(me));

        service.changeOwnPassword(new PasswordForm("the-old-password", "a-brand-new-password", "a-brand-new-password"));

        assertTrue(hasher.matches("a-brand-new-password", me.getPasswordHash()));
        assertFalse(hasher.matches("the-old-password", me.getPasswordHash()));
    }

    @Test
    void aWrongCurrentPasswordChangesNothing() {
        User me = withPassword(tech1, "the-old-password");
        String before = me.getPasswordHash();
        currentUser.login(me);
        when(users.findById(10L)).thenReturn(Optional.of(me));

        InvalidInputException e = assertThrows(InvalidInputException.class, () -> service.changeOwnPassword(
                new PasswordForm("not-my-password", "a-brand-new-password", "a-brand-new-password")));

        assertEquals("currentPassword", e.getField());
        assertEquals(before, me.getPasswordHash());
    }

    @Test
    void theTwoNewPasswordsMustMatch() {
        User me = withPassword(tech1, "the-old-password");
        currentUser.login(me);
        when(users.findById(10L)).thenReturn(Optional.of(me));

        InvalidInputException e = assertThrows(InvalidInputException.class, () -> service.changeOwnPassword(
                new PasswordForm("the-old-password", "a-brand-new-password", "another-new-password")));

        assertEquals("confirmPassword", e.getField());
    }

    @Test
    void nobodyLoggedInCannotChangeAPassword() {
        assertThrows(NotAuthenticatedException.class, () -> service.changeOwnPassword(
                new PasswordForm("x", "a-brand-new-password", "a-brand-new-password")));
        verify(users, never()).findById(any());
    }

    private User withPassword(User user, String raw) {
        user.setPasswordHash(hasher.hash(raw));
        return user;
    }
}
