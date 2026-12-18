package com.communityrepair.api;

import com.communityrepair.service.ServiceException;

import java.util.Map;

/** A JSON body that breaks its Bean Validation rules. HTTP 400 with one message per field. */
public class ValidationFailedException extends ServiceException {

    private final Map<String, String> fieldErrors;

    public ValidationFailedException(Map<String, String> fieldErrors) {
        super("The request has invalid fields.");
        this.fieldErrors = Map.copyOf(fieldErrors);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
