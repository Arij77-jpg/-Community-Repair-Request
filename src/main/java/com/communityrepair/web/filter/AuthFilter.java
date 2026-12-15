package com.communityrepair.web.filter;

import com.communityrepair.model.Role;
import com.communityrepair.security.CurrentUser;
import jakarta.inject.Inject;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * Guards the staff area of the web interface (mapped to /app/* in web.xml).
 *
 *   not logged in            -> redirect to /login
 *   /app/admin/* without ADMIN -> 403
 *
 * This is the first line of defence only. The services check the role again, so a request that
 * bypasses this filter (for example through the REST API) is still refused.
 */
public class AuthFilter extends HttpFilter {

    @Inject
    CurrentUser currentUser;

    @Override
    protected void doFilter(HttpServletRequest req, HttpServletResponse resp, FilterChain chain)
            throws IOException, ServletException {
        if (!currentUser.isLoggedIn()) {
            resp.sendRedirect(req.getContextPath() + "/login");
            return;
        }
        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (path.startsWith("/app/admin") && !currentUser.hasRole(Role.ADMIN)) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, "This page is for administrators only.");
            return;
        }
        chain.doFilter(req, resp);
    }
}
