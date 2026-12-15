package com.communityrepair.web;

import com.communityrepair.dto.CategoryForm;
import com.communityrepair.model.Category;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.AlreadyExistsException;
import com.communityrepair.service.CategoryService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Validator;

import java.io.IOException;
import java.util.Map;

/**
 * Admin category management: list and create.
 * The servlet only translates HTTP <-> Java. The rules (admin only, unique name) live in CategoryService.
 */
@WebServlet("/app/admin/categories")
public class CategoryAdminServlet extends HttpServlet {

    @Inject
    CategoryService categoryService;

    @Inject
    Validator validator;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        showPage(req, resp, new CategoryForm(), Map.of());
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        CategoryForm form = new CategoryForm(req.getParameter("name"), req.getParameter("description"));

        Map<String, String> errors = WebSupport.fieldErrors(validator.validate(form));
        if (!errors.isEmpty()) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            showPage(req, resp, form, errors);
            return;
        }

        try {
            Category created = categoryService.create(form.getName(), form.getDescription());
            WebSupport.flash(req, "Category \"" + created.getName() + "\" created.");
            WebSupport.redirect(req, resp, "/app/admin/categories");
        } catch (AlreadyExistsException e) {
            resp.setStatus(HttpServletResponse.SC_CONFLICT);
            showPage(req, resp, form, Map.of("name", e.getMessage()));
        } catch (AccessDeniedException e) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, e.getMessage());
        }
    }

    private void showPage(HttpServletRequest req, HttpServletResponse resp, CategoryForm form,
                          Map<String, String> errors) throws ServletException, IOException {
        req.setAttribute("categories", categoryService.listAll());
        req.setAttribute("form", form);
        req.setAttribute("errors", errors);
        WebSupport.render(req, resp, "admin/categories");
    }
}
