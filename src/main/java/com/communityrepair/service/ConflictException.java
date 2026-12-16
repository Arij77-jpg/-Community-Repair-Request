package com.communityrepair.service;

/** The request clashes with the current state of the data. Becomes HTTP 409. */
public class ConflictException extends ServiceException {

    public ConflictException(String message) {
        super(message);
    }
}
