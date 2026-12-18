package com.communityrepair.api;

import com.communityrepair.dto.ErrorDto;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.ConflictException;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.NotAuthenticatedException;
import com.communityrepair.service.NotFoundException;
import com.communityrepair.service.ServiceException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.Map;

/** Turns the service layer's business errors into the right HTTP status and a JSON error body. */
@Provider
public class ServiceExceptionMapper implements ExceptionMapper<ServiceException> {

    @Override
    public Response toResponse(ServiceException e) {
        Status status = switch (e) {
            case NotFoundException ignored -> Status.NOT_FOUND;            // 404
            case ConflictException ignored -> Status.CONFLICT;             // 409: already claimed, duplicate, stale...
            case NotAuthenticatedException ignored -> Status.UNAUTHORIZED; // 401
            case AccessDeniedException ignored -> Status.FORBIDDEN;        // 403: wrong role, not yours
            default -> Status.BAD_REQUEST;                                 // 400
        };
        Map<String, String> fieldErrors = switch (e) {
            case ValidationFailedException invalid -> invalid.getFieldErrors();
            case InvalidInputException invalid -> Map.of(invalid.getField(), invalid.getMessage());
            default -> Map.of();
        };
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(new ErrorDto(status.getStatusCode(), status.getReasonPhrase(), e.getMessage(), fieldErrors))
                .build();
    }
}
