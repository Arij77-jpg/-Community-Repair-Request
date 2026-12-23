package com.communityrepair.web;

import com.communityrepair.service.CategoryService;
import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Public home page: the active categories and the real figures of the backlog. */
@WebServlet("")
public class HomeServlet extends HttpServlet {

    @Inject
    CategoryService categoryService;

    @Inject
    IssueService issueService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        req.setAttribute("categories", categoryService.listActive());
        req.setAttribute("stats", issueService.publicStats());
        WebSupport.render(req, resp, "home");
    }
}
