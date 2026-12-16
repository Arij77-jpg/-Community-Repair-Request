package com.communityrepair.service;

/** "Already taken" (R7): a duplicate name, an issue already claimed... Becomes HTTP 409. */
public class AlreadyExistsException extends ConflictException {

    public AlreadyExistsException(String message) {
        super(message);
    }
}
