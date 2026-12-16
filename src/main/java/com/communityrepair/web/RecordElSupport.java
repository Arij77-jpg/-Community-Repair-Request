package com.communityrepair.web;

import jakarta.el.RecordELResolver;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;
import jakarta.servlet.jsp.JspFactory;

/**
 * Lets the JSPs read Java records (our DTOs) with ${issue.title}.
 *
 * Jakarta EL 6 ships a RecordELResolver, but the JSP engine does not add it to its resolver chain by
 * itself, so ${issue.title} printed nothing. This adds it once, when the application starts.
 */
@WebListener
public class RecordElSupport implements ServletContextListener {

    @Override
    public void contextInitialized(ServletContextEvent event) {
        JspFactory.getDefaultFactory()
                .getJspApplicationContext(event.getServletContext())
                .addELResolver(new RecordELResolver());
    }
}
