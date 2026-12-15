package com.communityrepair.service;

/** Nobody is logged in. Becomes HTTP 401 (API) or a redirect to the login page (web). */
public class NotAuthenticatedException extends ServiceException {

    public NotAuthenticatedException() {
        super("You must log in first.");
    }
}
