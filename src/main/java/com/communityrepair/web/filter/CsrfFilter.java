package com.communityrepair.web.filter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * CSRF protection for the HTML forms (R6).
 *
 * Every session gets a random token. Every form contains it in a hidden field "_csrf". A POST whose
 * token does not match the session's token is refused with 403: a malicious site can make the browser
 * send the session cookie, but it cannot read the token.
 *
 * The JSON API (/api/*) uses a header instead of a form field: an API write (POST, PUT, PATCH, DELETE)
 * made with a session that has a token must send it in X-CSRF-Token. Another site cannot set a custom
 * header on a cross-site request without a CORS preflight, which this server never allows. A request
 * with no session (a resident reporting a problem with curl) needs no token: it carries no login to
 * abuse. Every logged-in session has a token, because both logins call rotateToken().
 * POST /api/auth/login is exempt: the client has no token before it logs in.
 *
 * Mapped to /* in web.xml. Static files (/css/*, /js/*) are skipped.
 */
public class CsrfFilter extends HttpFilter {

    public static final String TOKEN_ATTRIBUTE = "csrfToken";
    public static final String TOKEN_PARAMETER = "_csrf";
    public static final String TOKEN_HEADER = "X-CSRF-Token";

    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    protected void doFilter(HttpServletRequest req, HttpServletResponse resp, FilterChain chain)
            throws IOException, ServletException {
        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (path.startsWith("/css/") || path.startsWith("/js/")) {
            chain.doFilter(req, resp);
            return;
        }
        if (path.startsWith("/api/")) {
            if (isApiWrite(req.getMethod()) && !path.equals("/api/auth/login") && !apiTokenOk(req)) {
                resp.setStatus(HttpServletResponse.SC_FORBIDDEN);
                resp.setContentType("application/json");
                resp.setCharacterEncoding("UTF-8");
                resp.getWriter().write("{\"status\":403,\"error\":\"Forbidden\",\"message\":"
                        + "\"Missing or wrong X-CSRF-Token header. Get the token from POST /api/auth/login "
                        + "or GET /api/auth/me.\",\"fieldErrors\":{}}");
                return;
            }
            chain.doFilter(req, resp);
            return;
        }
        if ("POST".equalsIgnoreCase(req.getMethod())) {
            HttpSession session = req.getSession(false);
            String expected = session == null ? null : (String) session.getAttribute(TOKEN_ATTRIBUTE);
            String actual = req.getParameter(TOKEN_PARAMETER);
            if (expected == null || actual == null || !constantTimeEquals(expected, actual)) {
                resp.sendError(HttpServletResponse.SC_FORBIDDEN,
                        "The form has expired or did not come from this site. Reload the page and try again.");
                return;
            }
        } else {
            ensureToken(req.getSession());
        }
        chain.doFilter(req, resp);
    }

    private static boolean isApiWrite(String method) {
        return !("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)
                || "OPTIONS".equalsIgnoreCase(method));
    }

    /** No session, or a session without a token (never logged in): nothing to protect. Otherwise the header must match. */
    private static boolean apiTokenOk(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        String expected = session == null ? null : (String) session.getAttribute(TOKEN_ATTRIBUTE);
        if (expected == null) {
            return true;
        }
        String actual = req.getHeader(TOKEN_HEADER);
        return actual != null && constantTimeEquals(expected, actual);
    }

    /** Gives the session a token if it has none. The JSPs read it as ${csrfToken}. */
    public static void ensureToken(HttpSession session) {
        if (session.getAttribute(TOKEN_ATTRIBUTE) == null) {
            rotateToken(session);
        }
    }

    /** A new token, used after login so a token seen before login is worthless afterwards. */
    public static void rotateToken(HttpSession session) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        session.setAttribute(TOKEN_ATTRIBUTE, Base64.getUrlEncoder().withoutPadding().encodeToString(bytes));
    }

    private static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
