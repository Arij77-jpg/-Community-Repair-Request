package com.communityrepair.service;

/** Logged in, but not allowed ("not yours", wrong role). Becomes HTTP 403. */
public class AccessDeniedException extends ServiceException {

    public AccessDeniedException(String message) {
        super(message);
    }
}
