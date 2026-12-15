package com.communityrepair.web;

import com.communityrepair.security.CurrentUser;
import jakarta.inject.Inject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;

/** Logout is a POST (with the CSRF token), so another site cannot log the user out with a link. */
@WebServlet("/logout")
public class LogoutServlet extends HttpServlet {

    @Inject
    CurrentUser currentUser;

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        currentUser.clear();
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.invalidate(); // the server forgets the session, not only the browser
        }
        resp.sendRedirect(req.getContextPath() + "/login?loggedOut=1");
    }
}
