package com.communityrepair.api;

import com.communityrepair.model.IssueStatus;
import com.communityrepair.service.InvalidInputException;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/** Boundary checks shared by the resources: the body is present, valid, and enum values are known. */
final class ApiInput {

    private ApiInput() {
    }

    /** Bean Validation on a JSON body. A missing body (null) is a 400 too, not a NullPointerException. */
    static <T> T valid(Validator validator, T body) {
        if (body == null) {
            throw new InvalidInputException("body", "Send a JSON object in the request body.");
        }
        Map<String, String> errors = new LinkedHashMap<>();
        for (ConstraintViolation<T> v : validator.validate(body)) {
            errors.putIfAbsent(v.getPropertyPath().toString(), v.getMessage());
        }
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
        return body;
    }

    /** "in_progress" -> IN_PROGRESS. Blank -> null. Unknown -> 400 that lists the accepted values. */
    static IssueStatus status(String field, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return IssueStatus.valueOf(value.strip().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            String accepted = Arrays.stream(IssueStatus.values()).map(Enum::name).collect(Collectors.joining(", "));
            throw new InvalidInputException(field, "Unknown status \"" + value.strip() + "\". Use one of: " + accepted + ".");
        }
    }
}
