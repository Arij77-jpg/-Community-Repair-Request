package com.communityrepair.web;

import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Admin actions on an issue: assign / reassign to a technician, and release back to OPEN. */
@WebServlet({"/app/admin/issues/assign", "/app/admin/issues/release"})
public class AdminIssueServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Long id = WebSupport.parseLong(req.getParameter("id"));
        if (id == null) {
            resp.sendError(HttpServletResponse.SC_BAD_REQUEST);
            return;
        }
        String back = "/app/issues/detail?id=" + id;
        Long version = WebSupport.parseLong(req.getParameter("version"));
        if (req.getServletPath().endsWith("/assign")) {
            Long technicianId = WebSupport.parseLong(req.getParameter("technicianId"));
            WebSupport.runAction(req, resp, back, "Issue assigned.",
                    () -> issueService.assign(id, technicianId, version));
        } else {
            WebSupport.runAction(req, resp, back, "Issue released. Any technician can claim it again.",
                    () -> issueService.release(id, version));
        }
    }
}
