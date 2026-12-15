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
 * Mapped to /* in web.xml. The JSON API (/api/*) and static files (/css/*) are skipped; the API's
 * write operations get their own protection in a later step.
 */
public class CsrfFilter extends HttpFilter {

    public static final String TOKEN_ATTRIBUTE = "csrfToken";
    public static final String TOKEN_PARAMETER = "_csrf";

    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    protected void doFilter(HttpServletRequest req, HttpServletResponse resp, FilterChain chain)
            throws IOException, ServletException {
        String path = req.getRequestURI().substring(req.getContextPath().length());
        if (path.startsWith("/api/") || path.startsWith("/css/")) {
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
