package com.communityrepair.service;

/** Nobody is logged in, or the login failed. Becomes HTTP 401 (API) or a redirect to the login page (web). */
public class NotAuthenticatedException extends ServiceException {

    public NotAuthenticatedException() {
        super("You must log in first.");
    }

    public NotAuthenticatedException(String message) {
        super(message);
    }
}
