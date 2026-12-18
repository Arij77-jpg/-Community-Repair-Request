package com.communityrepair.dto;

/** JSON body of POST /api/auth/login. */
public record LoginRequest(String username, String password) {
}
