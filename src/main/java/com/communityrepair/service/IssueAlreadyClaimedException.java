package com.communityrepair.service;

/** The claim lost: another technician holds the issue. A normal outcome, not a crash. HTTP 409. */
public class IssueAlreadyClaimedException extends AlreadyExistsException {

    public IssueAlreadyClaimedException(String message) {
        super(message);
    }
}
