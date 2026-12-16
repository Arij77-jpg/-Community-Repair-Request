package com.communityrepair.service;

/**
 * Someone changed the issue after this user loaded it (the @Version check failed). HTTP 409.
 * The user reloads the page and sees the current state instead of overwriting it.
 */
public class ConcurrentChangeException extends ConflictException {

    public ConcurrentChangeException() {
        super("This issue was changed by someone else in the meantime. Reload the page and try again.");
    }
}
