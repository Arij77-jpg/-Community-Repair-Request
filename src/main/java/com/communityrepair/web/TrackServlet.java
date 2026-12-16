package com.communityrepair.web;

import com.communityrepair.service.IssueService;
import com.communityrepair.service.NotFoundException;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Resident tracking by ticket code, without an account. A read only, so a GET. */
@WebServlet("/track")
public class TrackServlet extends HttpServlet {

    /** Real codes are 12 characters; anything much longer is not looked up at all. */
    private static final int MAX_CODE_LENGTH = 30;

    @Inject
    IssueService issueService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        String code = req.getParameter("code");
        if (code != null && !code.isBlank()) {
            req.setAttribute("code", code.strip());
            try {
                if (code.length() > MAX_CODE_LENGTH) {
                    throw new NotFoundException("No request matches this ticket code.");
                }
                req.setAttribute("tracking", issueService.track(code));
            } catch (NotFoundException e) {
                resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                req.setAttribute("notFound", e.getMessage());
            }
        }
        WebSupport.render(req, resp, "track");
    }
}
