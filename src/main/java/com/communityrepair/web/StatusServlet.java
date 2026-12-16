package com.communityrepair.web;

import com.communityrepair.model.IssueStatus;
import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Moves an issue to its next status. The rules (holder only, allowed moves) are in IssueService. */
@WebServlet("/app/issues/status")
public class StatusServlet extends HttpServlet {

    static final int MAX_NOTE = 255;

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
        IssueStatus target = WebSupport.parseEnum(IssueStatus.class, req.getParameter("status"));
        Long version = WebSupport.parseLong(req.getParameter("version"));
        String note = req.getParameter("note");
        if (note != null && note.strip().length() > MAX_NOTE) {
            WebSupport.flashError(req, "The note must be at most " + MAX_NOTE + " characters.");
            WebSupport.redirect(req, resp, back);
            return;
        }
        String label = target == null ? "" : target.getLabel();
        WebSupport.runAction(req, resp, back, "Status changed to " + label + ".",
                () -> issueService.changeStatus(id, target, version, note));
    }
}
