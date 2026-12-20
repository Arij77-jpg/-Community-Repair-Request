package com.communityrepair.service;

import com.communityrepair.dto.AccountDto;
import com.communityrepair.dto.AccountForm;
import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import com.communityrepair.repository.UserRepository;
import com.communityrepair.security.CurrentUser;
import com.communityrepair.security.PasswordHasher;
import jakarta.ejb.Stateless;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;

/**
 * Account management (user story 8): the admin creates technician accounts and disables or enables them.
 * A disabled account cannot log in (AuthService refuses it). Accounts are never deleted, because the
 * history and the comments point to them.
 */
@Stateless
public class UserService {

    @Inject
    UserRepository users;

    @Inject
    PasswordHasher hasher;

    @Inject
    CurrentUser currentUser;

    public List<AccountDto> listAccounts() {
        currentUser.requireRole(Role.ADMIN);
        return users.findAll().stream().map(AccountDto::from).toList();
    }

    /** The format of the form is checked at the boundary (Bean Validation); this checks the rules. */
    @Transactional
    public AccountDto createTechnician(AccountForm form) {
        currentUser.requireRole(Role.ADMIN);
        if (users.existsByUsername(form.getUsername())) {
            throw new AlreadyExistsException("The username \"" + form.getUsername() + "\" is already taken.");
        }
        User user = new User(form.getUsername(), hasher.hash(form.getPassword()), form.getFullName().strip(),
                Role.TECHNICIAN);
        return AccountDto.from(users.save(user));
    }

    @Transactional
    public void setActive(Long userId, boolean active) {
        currentUser.requireRole(Role.ADMIN);
        User user = (userId == null ? java.util.Optional.<User>empty() : users.findById(userId))
                .orElseThrow(() -> new NotFoundException("Account " + userId + " does not exist."));
        if (!active && user.getId().equals(currentUser.getId())) {
            throw new InvalidInputException("userId", "You cannot disable your own account.");
        }
        user.setActive(active);
    }
}
