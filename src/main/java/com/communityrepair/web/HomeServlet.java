package com.communityrepair.web;

import com.communityrepair.service.CategoryService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Public home page. For now it lists the active categories (a read path through every layer). */
@WebServlet("")
public class HomeServlet extends HttpServlet {

    @Inject
    CategoryService categoryService;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        req.setAttribute("categories", categoryService.listActive());
        WebSupport.render(req, resp, "home");
    }
}
