package com.communityrepair.dto;

import com.communityrepair.model.Role;

/**
 * Who is logged in, returned by POST /api/auth/login and GET /api/auth/me.
 * {@code csrfToken} must be sent back in the X-CSRF-Token header on every API write made with this session.
 */
public record SessionDto(String username, String fullName, Role role, String csrfToken) {
}
