package com.communityrepair.api;

import com.communityrepair.dto.ErrorDto;
import jakarta.json.bind.JsonbException;
import jakarta.json.stream.JsonParsingException;
import jakarta.ws.rs.ProcessingException;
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

    /** RESTEasy wraps a JSON-B parse error of the request body in a ProcessingException. */
    private static boolean isUnreadableBody(Throwable e) {
        if (!(e instanceof ProcessingException)) {
            return false;
        }
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof JsonbException || t instanceof JsonParsingException) {
                return true;
            }
        }
        return false;
    }

    @Override
    public Response toResponse(Throwable e) {
        int status;
        String message;
        if (isUnreadableBody(e)) {
            status = 400;
            message = "The request body is not valid JSON, or a value has the wrong type (for example an unknown priority).";
        } else if (e instanceof WebApplicationException wae) {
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
