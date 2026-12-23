package com.communityrepair.web;

import com.communityrepair.dto.CategoryForm;
import com.communityrepair.model.Category;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.AlreadyExistsException;
import com.communityrepair.service.CategoryService;
import com.communityrepair.service.NotFoundException;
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
 * Admin category management: list, create, edit, disable and enable.
 * The servlet only translates HTTP <-> Java. The rules (admin only, unique name) live in CategoryService.
 */
@WebServlet("/app/admin/categories")
public class CategoryAdminServlet extends HttpServlet {

    private static final String PAGE = "/app/admin/categories";

    @Inject
    CategoryService categoryService;

    @Inject
    Validator validator;

    /** The list with an empty "new category" form, or with ?edit={id} the form of that category. */
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        if (req.getParameter("edit") == null) {
            showPage(req, resp, null, new CategoryForm(), Map.of());
            return;
        }
        try {
            Category category = categoryService.get(WebSupport.parseLong(req.getParameter("edit")));
            showPage(req, resp, category.getId(), new CategoryForm(category.getName(), category.getDescription()),
                    Map.of());
        } catch (NotFoundException e) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND, e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String action = req.getParameter("action");
        Long id = WebSupport.parseLong(req.getParameter("categoryId"));
        if ("disable".equals(action) || "enable".equals(action)) {
            boolean enable = "enable".equals(action);
            WebSupport.runAction(req, resp, PAGE,
                    enable ? "Category enabled." : "Category disabled. Residents can no longer choose it.",
                    () -> categoryService.setActive(id, enable));
            return;
        }

        boolean update = "update".equals(action);
        Long editId = update ? id : null;
        CategoryForm form = new CategoryForm(req.getParameter("name"), req.getParameter("description"));
        Map<String, String> errors = WebSupport.fieldErrors(validator.validate(form));
        if (!errors.isEmpty()) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            showPage(req, resp, editId, form, errors);
            return;
        }

        try {
            Category saved = update
                    ? categoryService.update(id, form.getName(), form.getDescription())
                    : categoryService.create(form.getName(), form.getDescription());
            WebSupport.flash(req, "Category \"" + saved.getName() + "\" " + (update ? "updated." : "created."));
            WebSupport.redirect(req, resp, PAGE);
        } catch (AlreadyExistsException e) {
            resp.setStatus(HttpServletResponse.SC_CONFLICT);
            showPage(req, resp, editId, form, Map.of("name", e.getMessage()));
        } catch (NotFoundException e) {
            resp.sendError(HttpServletResponse.SC_NOT_FOUND, e.getMessage());
        } catch (AccessDeniedException e) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, e.getMessage());
        }
    }

    /** @param editId the category being edited, or null when the form creates a new one */
    private void showPage(HttpServletRequest req, HttpServletResponse resp, Long editId, CategoryForm form,
                          Map<String, String> errors) throws ServletException, IOException {
        req.setAttribute("categories", categoryService.listAll());
        req.setAttribute("editId", editId);
        req.setAttribute("form", form);
        req.setAttribute("errors", errors);
        WebSupport.render(req, resp, "admin/categories");
    }
}
