package com.communityrepair.service;

/** The move is not allowed from the issue's current status (for example RESOLVED -> CLAIMED). HTTP 409. */
public class InvalidStatusChangeException extends ConflictException {

    public InvalidStatusChangeException(String message) {
        super(message);
    }
}
