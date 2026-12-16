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

/** The staff issue list, with filters and a "claim" button on each open issue. ?mine=1 shows "my issues". */
@WebServlet("/app/issues")
public class StaffIssuesServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Inject
    CategoryService categoryService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        IssueStatus status = WebSupport.parseEnum(IssueStatus.class, req.getParameter("status"));
        Long categoryId = WebSupport.parseLong(req.getParameter("category"));
        boolean mine = "1".equals(req.getParameter("mine"));
        req.setAttribute("issues", issueService.listForStaff(status, categoryId, mine));
        req.setAttribute("statuses", IssueStatus.values());
        req.setAttribute("categories", categoryService.listActive());
        req.setAttribute("selectedStatus", status);
        req.setAttribute("selectedCategory", categoryId);
        req.setAttribute("mine", mine);
        WebSupport.render(req, resp, "staff/issues");
    }
}
