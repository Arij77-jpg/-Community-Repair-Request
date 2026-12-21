package com.communityrepair.web;

import com.communityrepair.dto.PasswordForm;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.UserService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Validator;

import java.io.IOException;
import java.util.Map;

/**
 * Settings page for any logged-in user (/app/* is protected by AuthFilter).
 *
 * Display preferences (theme, text size, density) are kept in the browser (localStorage, js/app.js):
 * they are cosmetic and need no server round trip. The password change goes through UserService.
 */
@WebServlet("/app/settings")
public class SettingsServlet extends HttpServlet {

    @Inject
    UserService userService;

    @Inject
    Validator validator;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        req.setAttribute("errors", Map.of());
        WebSupport.render(req, resp, "settings");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        PasswordForm form = new PasswordForm(req.getParameter("currentPassword"), req.getParameter("newPassword"),
                req.getParameter("confirmPassword"));
        Map<String, String> errors = WebSupport.fieldErrors(validator.validate(form));
        if (errors.isEmpty()) {
            try {
                userService.changeOwnPassword(form);
                WebSupport.flash(req, "Your password has been changed.");
                WebSupport.redirect(req, resp, "/app/settings");
                return;
            } catch (InvalidInputException e) {
                errors = Map.of(e.getField(), e.getMessage());
            }
        }
        // Passwords are never sent back to the page.
        resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
        req.setAttribute("errors", errors);
        WebSupport.render(req, resp, "settings");
    }
}
