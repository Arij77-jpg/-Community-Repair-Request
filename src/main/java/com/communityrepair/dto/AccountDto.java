package com.communityrepair.dto;

import com.communityrepair.model.Role;
import com.communityrepair.model.User;

/** An account on the admin's account page. Never the password hash. */
public record AccountDto(Long id, String username, String fullName, Role role, boolean active) {

    public static AccountDto from(User user) {
        return new AccountDto(user.getId(), user.getUsername(), user.getFullName(), user.getRole(), user.isActive());
    }
}
