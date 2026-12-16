package com.communityrepair.web;

import com.communityrepair.model.IssueStatus;
import com.communityrepair.service.CategoryService;
import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** The public backlog: status, priority and age of every issue, without private details. */
@WebServlet("/issues")
public class PublicIssuesServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Inject
    CategoryService categoryService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        IssueStatus status = WebSupport.parseEnum(IssueStatus.class, req.getParameter("status"));
        Long categoryId = WebSupport.parseLong(req.getParameter("category"));
        req.setAttribute("issues", issueService.listPublic(status, categoryId));
        req.setAttribute("statuses", IssueStatus.values());
        req.setAttribute("categories", categoryService.listActive());
        req.setAttribute("selectedStatus", status);
        req.setAttribute("selectedCategory", categoryId);
        WebSupport.render(req, resp, "issues");
    }
}
