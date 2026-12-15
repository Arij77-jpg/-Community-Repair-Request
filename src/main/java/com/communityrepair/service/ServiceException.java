package com.communityrepair.service;

import jakarta.ejb.ApplicationException;

/**
 * Base class for the business errors the web and REST layers turn into a message or a status code.
 *
 * {@code @ApplicationException(rollback = true)}: the EJB container must pass these exceptions to the
 * caller as they are (not wrapped in an EJBException) and still roll the transaction back.
 */
@ApplicationException(rollback = true, inherited = true)
public abstract class ServiceException extends RuntimeException {

    protected ServiceException(String message) {
        super(message);
    }
}
