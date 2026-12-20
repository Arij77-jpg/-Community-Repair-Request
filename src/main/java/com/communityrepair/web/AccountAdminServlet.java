package com.communityrepair.web;

import com.communityrepair.dto.AccountForm;
import com.communityrepair.service.AccessDeniedException;
import com.communityrepair.service.AlreadyExistsException;
import com.communityrepair.service.UserService;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Validator;

import java.io.IOException;
import java.util.Map;

/** Admin account page: list accounts, create a technician, disable or enable an account. */
@WebServlet("/app/admin/accounts")
public class AccountAdminServlet extends HttpServlet {

    private static final String PAGE = "/app/admin/accounts";

    @Inject
    UserService userService;

    @Inject
    Validator validator;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        WebSupport.consumeFlash(req);
        showPage(req, resp, new AccountForm(), Map.of());
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        String action = req.getParameter("action");
        if ("disable".equals(action) || "enable".equals(action)) {
            Long id = WebSupport.parseLong(req.getParameter("userId"));
            boolean enable = "enable".equals(action);
            WebSupport.runAction(req, resp, PAGE, enable ? "Account enabled." : "Account disabled. It can no longer log in.",
                    () -> userService.setActive(id, enable));
            return;
        }

        AccountForm form = new AccountForm(req.getParameter("username"), req.getParameter("fullName"),
                req.getParameter("password"));
        Map<String, String> errors = WebSupport.fieldErrors(validator.validate(form));
        if (!errors.isEmpty()) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            showPage(req, resp, form, errors);
            return;
        }
        try {
            var created = userService.createTechnician(form);
            WebSupport.flash(req, "Technician account \"" + created.username() + "\" created.");
            WebSupport.redirect(req, resp, PAGE);
        } catch (AlreadyExistsException e) {
            resp.setStatus(HttpServletResponse.SC_CONFLICT);
            showPage(req, resp, form, Map.of("username", e.getMessage()));
        } catch (AccessDeniedException e) {
            resp.sendError(HttpServletResponse.SC_FORBIDDEN, e.getMessage());
        }
    }

    private void showPage(HttpServletRequest req, HttpServletResponse resp, AccountForm form,
                          Map<String, String> errors) throws ServletException, IOException {
        req.setAttribute("accounts", userService.listAccounts());
        // The password is never sent back to the page, even after an error.
        req.setAttribute("form", new AccountForm(form.getUsername(), form.getFullName(), null));
        req.setAttribute("errors", errors);
        WebSupport.render(req, resp, "admin/accounts");
    }
}
