package com.communityrepair.service;

/**
 * Input that is well-formed but breaks a business rule (an inactive category, a user who is not a
 * technician). Carries the form field it belongs to, so the page can show it next to that field. HTTP 400.
 */
public class InvalidInputException extends ServiceException {

    private final String field;

    public InvalidInputException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String getField() {
        return field;
    }
}
