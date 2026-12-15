package com.communityrepair.service;

/** "Not found" (R7). Becomes HTTP 404. */
public class NotFoundException extends ServiceException {

    public NotFoundException(String message) {
        super(message);
    }
}
