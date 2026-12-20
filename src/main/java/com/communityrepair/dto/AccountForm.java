package com.communityrepair.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * The admin's "new technician" form. Bean Validation checks the format; UserService checks that the
 * username is free.
 */
public class AccountForm {

    @NotBlank(message = "Choose a username.")
    @Pattern(regexp = "[a-z0-9._-]{3,50}",
            message = "3 to 50 characters: lower-case letters, digits, dot, dash or underscore.")
    private String username;

    @NotBlank(message = "Give the technician's full name.")
    @Size(max = 100, message = "The name must be at most 100 characters.")
    private String fullName;

    @NotBlank(message = "Choose a password.")
    @Size(min = 12, max = 72, message = "The password must be 12 to 72 characters.")
    private String password;

    public AccountForm() {
    }

    public AccountForm(String username, String fullName, String password) {
        this.username = username == null ? null : username.strip();
        this.fullName = fullName;
        this.password = password;
    }

    public String getUsername() {
        return username;
    }

    public String getFullName() {
        return fullName;
    }

    public String getPassword() {
        return password;
    }
}
