package com.communityrepair.api;

import com.communityrepair.dto.ErrorDto;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.AlreadyExistsException;
import com.communityrepair.service.NotAuthenticatedException;
import com.communityrepair.service.NotFoundException;
import com.communityrepair.service.ServiceException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

/** Turns the service layer's business errors into the right HTTP status and a JSON error body. */
@Provider
public class ServiceExceptionMapper implements ExceptionMapper<ServiceException> {

    @Override
    public Response toResponse(ServiceException e) {
        Status status = switch (e) {
            case NotFoundException ignored -> Status.NOT_FOUND;            // 404
            case AlreadyExistsException ignored -> Status.CONFLICT;        // 409
            case NotAuthenticatedException ignored -> Status.UNAUTHORIZED; // 401
            case AccessDeniedException ignored -> Status.FORBIDDEN;        // 403
            default -> Status.BAD_REQUEST;                                 // 400
        };
        return Response.status(status)
                .type(MediaType.APPLICATION_JSON)
                .entity(ErrorDto.of(status.getStatusCode(), status.getReasonPhrase(), e.getMessage()))
                .build();
    }
}
