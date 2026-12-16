package com.communityrepair.web;

import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.NotFoundException;
import com.communityrepair.service.ServiceException;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.ConstraintViolation;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Small helpers shared by the servlets: forwarding to views, redirects, flash messages, parsing, errors. */
public final class WebSupport {

    private static final String FLASH = "flash";
    private static final String FLASH_ERROR = "flashError";

    private WebSupport() {
    }

    /** Renders /WEB-INF/views/{view}.jsp. JSPs under WEB-INF cannot be opened directly by a browser. */
    public static void render(HttpServletRequest req, HttpServletResponse resp, String view)
            throws ServletException, IOException {
        req.getRequestDispatcher("/WEB-INF/views/" + view + ".jsp").forward(req, resp);
    }

    /** Post/Redirect/Get: every successful POST ends here. Paths are always built by the servlets. */
    public static void redirect(HttpServletRequest req, HttpServletResponse resp, String path) throws IOException {
        resp.sendRedirect(req.getContextPath() + path);
    }

    /** A success message shown once, on the page after the redirect. */
    public static void flash(HttpServletRequest req, String message) {
        req.getSession().setAttribute(FLASH, message);
    }

    /** An error message shown once, on the page after the redirect ("already claimed"...). */
    public static void flashError(HttpServletRequest req, String message) {
        req.getSession().setAttribute(FLASH_ERROR, message);
    }

    /** Moves the flash messages from the session to the request, so they are displayed only once. */
    public static void consumeFlash(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session == null) {
            return;
        }
        for (String key : new String[]{FLASH, FLASH_ERROR}) {
            Object message = session.getAttribute(key);
            if (message != null) {
                req.setAttribute(key, message);
                session.removeAttribute(key);
            }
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

    /** A request parameter as a Long, or null when it is missing or not a number. */
    public static Long parseLong(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(value.strip());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** A request parameter as an enum constant, or null when it is missing or unknown. */
    public static <E extends Enum<E>> E parseEnum(Class<E> type, String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.strip());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /**
     * Runs a staff action from a form and always ends with a redirect (PRG).
     *
     *   success                     -> the success message on the next page
     *   "not found" / "not yours"    -> 404 / 403 error page
     *   any other business error     -> its message on the next page (e.g. "Too late: ... already claimed")
     */
    public static void runAction(HttpServletRequest req, HttpServletResponse resp, String back,
                                 String successMessage, Runnable action) throws IOException {
        try {
            action.run();
            flash(req, successMessage);
        } catch (NotFoundException e) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND, e.getMessage());
            return;
        } catch (AccessDeniedException e) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, e.getMessage());
            return;
        } catch (ServiceException e) {
            flashError(req, e.getMessage());
        }
        redirect(req, resp, back);
    }
}
