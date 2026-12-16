package com.communityrepair.dto;

import com.communityrepair.model.User;

/** A technician in the admin's "assign to" list. */
public record UserOptionDto(Long id, String fullName) {

    public static UserOptionDto from(User user) {
        return new UserOptionDto(user.getId(), user.getFullName());
    }
}
