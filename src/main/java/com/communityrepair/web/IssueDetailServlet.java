package com.communityrepair.web;

import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.IssueService;
import com.communityrepair.service.NotFoundException;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Map;

/**
 * One issue for staff: details, private reporter data, full history, all comments, and the action
 * forms the current user may use. POST adds a comment.
 */
@WebServlet("/app/issues/detail")
public class IssueDetailServlet extends HttpServlet {

    static final int MAX_COMMENT = 1000;

    @Inject
    IssueService issueService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        show(req, resp, WebSupport.parseLong(req.getParameter("id")), Map.of(), null);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        Long id = WebSupport.parseLong(req.getParameter("id"));
        String body = req.getParameter("body");
        boolean internal = "on".equals(req.getParameter("internal"));

        String error = null;
        if (body == null || body.isBlank()) {
            error = "Write a comment.";
        } else if (body.strip().length() > MAX_COMMENT) {
            error = "A comment must be at most " + MAX_COMMENT + " characters.";
        }
        if (error != null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            show(req, resp, id, Map.of("body", error), body);
            return;
        }
        try {
            issueService.addComment(id, body, internal);
            WebSupport.flash(req, internal ? "Internal comment added." : "Comment added. The resident can see it.");
            WebSupport.redirect(req, resp, "/app/issues/detail?id=" + id);
        } catch (InvalidInputException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            show(req, resp, id, Map.of(e.getField(), e.getMessage()), body);
        } catch (NotFoundException e) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND, e.getMessage());
        } catch (AccessDeniedException e) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, e.getMessage());
        }
    }

    private void show(HttpServletRequest req, HttpServletResponse resp, Long id, Map<String, String> errors,
                      String commentBody) throws ServletException, IOException {
        try {
            var detail = issueService.detail(id);
            req.setAttribute("detail", detail);
            if (detail.canAssign()) {
                req.setAttribute("technicians", issueService.assignableTechnicians());
            }
        } catch (NotFoundException e) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND, e.getMessage());
            return;
        }
        req.setAttribute("errors", errors);
        req.setAttribute("commentBody", commentBody);
        WebSupport.render(req, resp, "staff/issue-detail");
    }
}
