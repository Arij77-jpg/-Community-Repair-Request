package com.communityrepair.web.filter;

import com.communityrepair.security.CurrentUser;
import com.communityrepair.service.AuthService;
import jakarta.inject.Inject;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;

/**
 * Ends the session of an account that an admin has disabled (mapped to /app/* and /api/* in web.xml).
 *
 * The login refuses a disabled account, but a session opened before that would keep working until it
 * times out. So every request made with a login asks the database whether the account is still active.
 * The trade-off is one lookup by primary key per staff request, in exchange for a disable that takes
 * effect at once. Requests without a login cost nothing.
 */
public class ActiveAccountFilter extends HttpFilter {

    @Inject
    CurrentUser currentUser;

    @Inject
    AuthService authService;

    @Override
    protected void doFilter(HttpServletRequest req, HttpServletResponse resp, FilterChain chain)
            throws IOException, ServletException {
        if (!currentUser.isLoggedIn() || authService.isActive(currentUser.getId())) {
            chain.doFilter(req, resp);
            return;
        }
        currentUser.clear();
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (path.startsWith("/api/")) {
            resp.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            resp.setContentType("application/json");
            resp.setCharacterEncoding("UTF-8");
            resp.getWriter().write("{\"status\":401,\"error\":\"Unauthorized\",\"message\":"
                    + "\"This account has been disabled.\",\"fieldErrors\":{}}");
        } else {
            resp.sendRedirect(req.getContextPath() + "/login?disabled=1");
        }
    }
}
