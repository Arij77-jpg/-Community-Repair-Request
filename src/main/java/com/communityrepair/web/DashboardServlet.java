package com.communityrepair.web;

import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Landing page after login: the number of issues in each status. Protected by AuthFilter (/app/*). */
@WebServlet("/app/dashboard")
public class DashboardServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        req.setAttribute("counts", issueService.countByStatus());
        WebSupport.render(req, resp, "dashboard");
    }
}
