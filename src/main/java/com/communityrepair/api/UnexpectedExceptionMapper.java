package com.communityrepair.api;

import com.communityrepair.dto.ErrorDto;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Last resort for the API: every other exception becomes a JSON error body, never a stack trace (R7).
 * JAX-RS's own errors (unknown path 404, wrong method 405, bad JSON 400) keep their status code.
 */
@Provider
public class UnexpectedExceptionMapper implements ExceptionMapper<Throwable> {

    private static final Logger LOG = Logger.getLogger(UnexpectedExceptionMapper.class.getName());

    @Override
    public Response toResponse(Throwable e) {
        int status;
        String message;
        if (e instanceof WebApplicationException wae) {
            status = wae.getResponse().getStatus();
            message = Response.Status.fromStatusCode(status) != null
                    ? Response.Status.fromStatusCode(status).getReasonPhrase()
                    : "Request failed";
        } else {
            LOG.log(Level.SEVERE, "Unexpected error in the REST API", e); // the details go to the server log only
            status = 500;
            message = "An unexpected error occurred.";
        }
        Response.Status known = Response.Status.fromStatusCode(status);
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(ErrorDto.of(status, known != null ? known.getReasonPhrase() : "Error", message))
                .build();
    }
}
