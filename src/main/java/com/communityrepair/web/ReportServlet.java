package com.communityrepair.web;

import com.communityrepair.dto.ReportForm;
import com.communityrepair.model.Priority;
import com.communityrepair.service.CategoryService;
import com.communityrepair.service.InvalidInputException;
import com.communityrepair.service.IssueService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Validator;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Public report form. No login: a resident gets a ticket code at the end. */
@WebServlet("/report")
public class ReportServlet extends HttpServlet {

    @Inject
    IssueService issueService;

    @Inject
    CategoryService categoryService;

    @Inject
    Validator validator;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        ReportForm form = new ReportForm();
        form.setPriority(Priority.MEDIUM);
        showForm(req, resp, form, Map.of());
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        ReportForm form = new ReportForm();
        form.setCategoryId(WebSupport.parseLong(req.getParameter("categoryId")));
        form.setTitle(req.getParameter("title"));
        form.setDescription(req.getParameter("description"));
        form.setLocation(req.getParameter("location"));
        form.setPriority(WebSupport.parseEnum(Priority.class, req.getParameter("priority")));
        form.setReporterName(req.getParameter("reporterName"));
        form.setReporterContact(req.getParameter("reporterContact"));

        Map<String, String> errors = WebSupport.fieldErrors(validator.validate(form));
        if (!errors.isEmpty()) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            showForm(req, resp, form, errors);
            return;
        }
        try {
            String code = issueService.report(form);
            WebSupport.flash(req, "Thank you! Your ticket code is " + code
                    + ". Keep it: it is the only way to follow your request.");
            WebSupport.redirect(req, resp, "/track?code=" + URLEncoder.encode(code, StandardCharsets.UTF_8));
        } catch (InvalidInputException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            showForm(req, resp, form, Map.of(e.getField(), e.getMessage()));
        }
    }

    private void showForm(HttpServletRequest req, HttpServletResponse resp, ReportForm form,
                          Map<String, String> errors) throws ServletException, IOException {
        req.setAttribute("form", form);
        req.setAttribute("errors", errors);
        req.setAttribute("categories", categoryService.listActive());
        req.setAttribute("priorities", Priority.values());
        WebSupport.render(req, resp, "report");
    }
}
