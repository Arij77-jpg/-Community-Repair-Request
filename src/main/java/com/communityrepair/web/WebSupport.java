package com.communityrepair.web;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.ConstraintViolation;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Small helpers shared by the servlets: forwarding to views, redirects, flash messages, field errors. */
public final class WebSupport {

    private static final String FLASH = "flash";

    private WebSupport() {
    }

    /** Renders /WEB-INF/views/{view}.jsp. JSPs under WEB-INF cannot be opened directly by a browser. */
    public static void render(HttpServletRequest req, HttpServletResponse resp, String view)
            throws ServletException, IOException {
        req.getRequestDispatcher("/WEB-INF/views/" + view + ".jsp").forward(req, resp);
    }

    /** Post/Redirect/Get: every successful POST ends here. */
    public static void redirect(HttpServletRequest req, HttpServletResponse resp, String path) throws IOException {
        resp.sendRedirect(req.getContextPath() + path);
    }

    /** A message shown once, on the page after the redirect. */
    public static void flash(HttpServletRequest req, String message) {
        req.getSession().setAttribute(FLASH, message);
    }

    /** Moves the flash message from the session to the request, so it is displayed only once. */
    public static void consumeFlash(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session != null && session.getAttribute(FLASH) != null) {
            req.setAttribute(FLASH, session.getAttribute(FLASH));
            session.removeAttribute(FLASH);
        }
    }

    /** Bean Validation violations as field name -> message, for the JSP. */
    public static <T> Map<String, String> fieldErrors(Set<ConstraintViolation<T>> violations) {
        Map<String, String> errors = new LinkedHashMap<>();
        for (ConstraintViolation<T> v : violations) {
            errors.putIfAbsent(v.getPropertyPath().toString(), v.getMessage());
        }
        return errors;
    }
}
