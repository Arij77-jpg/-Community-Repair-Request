package com.communityrepair.web;

import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/**
 * "Claim" button. Losing the race is a normal outcome: the technician is sent back with the message
 * "Too late: ... has already claimed this issue", never an error page.
 */
@WebServlet("/app/issues/claim")
public class ClaimServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Long id = WebSupport.parseLong(req.getParameter("id"));
        // Only two fixed destinations: the redirect target is never taken from the request (no open redirect).
        String back = "detail".equals(req.getParameter("back")) && id != null
                ? "/app/issues/detail?id=" + id
                : "/app/issues";
        WebSupport.runAction(req, resp, back, "You claimed the issue. It is now yours.",
                () -> issueService.claim(id));
    }
}
