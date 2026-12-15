package com.communityrepair.security;

import com.communityrepair.model.Role;
import com.communityrepair.model.User;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.NotAuthenticatedException;
import jakarta.enterprise.context.SessionScoped;
import jakarta.inject.Named;

import java.io.Serializable;
import java.util.Arrays;

/**
 * Who is logged in, kept for the whole HTTP session.
 *
 * Why @SessionScoped: login state must survive from one request to the next, and it belongs to one
 * browser session only. It stores a few plain values (not the User entity), so the session stays small
 * and serialisable and never holds a detached entity.
 *
 * Services call {@link #requireRole(Role...)} so that authorisation is checked on the server for both
 * the web path and the REST path, not only in the filter.
 */
@Named
@SessionScoped
public class CurrentUser implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;
    private String username;
    private String fullName;
    private Role role;

    public void login(User user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.fullName = user.getFullName();
        this.role = user.getRole();
    }

    public void clear() {
        id = null;
        username = null;
        fullName = null;
        role = null;
    }

    public boolean isLoggedIn() {
        return id != null;
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    public boolean hasRole(Role... allowed) {
        return isLoggedIn() && Arrays.asList(allowed).contains(role);
    }

    /** Throws 401 if nobody is logged in, 403 if the role is not one of {@code allowed}. */
    public void requireRole(Role... allowed) {
        if (!isLoggedIn()) {
            throw new NotAuthenticatedException();
        }
        if (!hasRole(allowed)) {
            throw new AccessDeniedException("Your role does not allow this action.");
        }
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }
}
