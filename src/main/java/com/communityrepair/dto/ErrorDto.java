package com.communityrepair.dto;

import java.util.Map;

/** The JSON body of every API error. Never contains a stack trace (R7). */
public record ErrorDto(int status, String error, String message, Map<String, String> fieldErrors) {

    public static ErrorDto of(int status, String error, String message) {
        return new ErrorDto(status, error, message, Map.of());
    }
}
