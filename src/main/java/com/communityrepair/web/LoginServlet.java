package com.communityrepair.web;

import com.communityrepair.model.User;
import com.communityrepair.security.CurrentUser;
import com.communityrepair.service.AuthService;
import com.communityrepair.web.filter.CsrfFilter;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/** Session login for technicians and admins. */
@WebServlet("/login")
public class LoginServlet extends HttpServlet {

    @Inject
    AuthService authService;

    @Inject
    CurrentUser currentUser;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        if (currentUser.isLoggedIn()) {
            WebSupport.redirect(req, resp, "/app/dashboard");
            return;
        }
        WebSupport.consumeFlash(req);
        WebSupport.render(req, resp, "login");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String username = req.getParameter("username");
        String password = req.getParameter("password");

        Map<String, String> errors = new LinkedHashMap<>();
        if (username == null || username.isBlank()) {
            errors.put("username", "Enter your username.");
        }
        if (password == null || password.isEmpty()) {
            errors.put("password", "Enter your password.");
        }

        Optional<User> user = errors.isEmpty() ? authService.authenticate(username, password) : Optional.empty();
        if (user.isEmpty()) {
            if (errors.isEmpty()) {
                // Same message for "unknown user" and "wrong password": do not reveal which usernames exist.
                req.setAttribute("loginError", "Invalid username or password.");
            }
            req.setAttribute("errors", errors);
            req.setAttribute("username", username);
            resp.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            WebSupport.render(req, resp, "login");
            return;
        }

        // Session fixation: the browser gets a new session id at login, so an id planted before
        // login is useless afterwards. changeSessionId() is used rather than invalidate() + new session
        // because the @SessionScoped CurrentUser bean must stay attached to the session being used.
        req.getSession(true);
        req.changeSessionId();
        CsrfFilter.rotateToken(req.getSession());
        currentUser.login(user.get());

        WebSupport.redirect(req, resp, "/app/dashboard");
    }
}
