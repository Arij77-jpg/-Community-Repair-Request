package com.communityrepair.api;

import com.communityrepair.dto.LoginRequest;
import com.communityrepair.dto.SessionDto;
import com.communityrepair.model.User;
import com.communityrepair.security.CurrentUser;
import com.communityrepair.service.AuthService;
import com.communityrepair.service.NotAuthenticatedException;
import com.communityrepair.web.filter.CsrfFilter;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * Session login for API clients: the same session (JSESSIONID cookie) and the same CurrentUser as the
 * web login, so the same role checks apply. The answer carries the CSRF token that every later API write
 * must send in the X-CSRF-Token header (checked by CsrfFilter).
 */
@Path("/auth")
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {

    @Inject
    AuthService authService;

    @Inject
    CurrentUser currentUser;

    @Context
    HttpServletRequest request;

    /** POST /api/auth/login {"username":"tech1","password":"..."} -> 200, or 401 with one generic message. */
    @POST
    @Path("/login")
    @Consumes(MediaType.APPLICATION_JSON)
    public SessionDto login(LoginRequest body) {
        if (body == null) {
            throw new NotAuthenticatedException("Send {\"username\": ..., \"password\": ...}.");
        }
        User user = authService.authenticate(body.username(), body.password())
                // same message for "unknown user" and "wrong password"
                .orElseThrow(() -> new NotAuthenticatedException("Invalid username or password."));

        // Session fixation: a new session id at login, as in LoginServlet.
        request.getSession(true);
        request.changeSessionId();
        HttpSession session = request.getSession();
        CsrfFilter.rotateToken(session);
        currentUser.login(user);
        return me();
    }

    /** GET /api/auth/me -> 200 with the logged-in user and the session's CSRF token, or 401. */
    @GET
    @Path("/me")
    public SessionDto me() {
        if (!currentUser.isLoggedIn()) {
            throw new NotAuthenticatedException();
        }
        HttpSession session = request.getSession();
        CsrfFilter.ensureToken(session);
        return new SessionDto(currentUser.getUsername(), currentUser.getFullName(), currentUser.getRole(),
                (String) session.getAttribute(CsrfFilter.TOKEN_ATTRIBUTE));
    }

    /** POST /api/auth/logout -> 204. The server forgets the session. Needs the CSRF header like any write. */
    @POST
    @Path("/logout")
    public Response logout() {
        currentUser.clear();
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return Response.noContent().build();
    }
}
