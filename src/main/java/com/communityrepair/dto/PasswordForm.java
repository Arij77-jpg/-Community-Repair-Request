package com.communityrepair.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * The "change my password" form on the settings page. Bean Validation checks the format; UserService
 * checks the current password and that the two new values match.
 */
public class PasswordForm {

    @NotBlank(message = "Enter your current password.")
    private String currentPassword;

    @NotBlank(message = "Choose a new password.")
    @Size(min = 12, max = 72, message = "The password must be 12 to 72 characters.")
    private String newPassword;

    @NotBlank(message = "Repeat the new password.")
    private String confirmPassword;

    public PasswordForm(String currentPassword, String newPassword, String confirmPassword) {
        this.currentPassword = currentPassword;
        this.newPassword = newPassword;
        this.confirmPassword = confirmPassword;
    }

    public String getCurrentPassword() {
        return currentPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }
}
