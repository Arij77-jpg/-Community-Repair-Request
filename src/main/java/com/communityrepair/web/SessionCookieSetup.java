package com.communityrepair.web;

import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

import java.util.logging.Logger;

/**
 * Marks the session cookie Secure (sent over HTTPS only) when REPAIR_SECURE_COOKIE=true.
 *
 * Why here and not in web.xml: the same WAR must run on a development server over plain HTTP (where a
 * Secure cookie would never come back, so nobody could log in) and in production over HTTPS. The server's
 * environment decides, like the database credentials. HttpOnly is always on (web.xml).
 */
@WebListener
public class SessionCookieSetup implements ServletContextListener {

    private static final Logger LOG = Logger.getLogger(SessionCookieSetup.class.getName());

    @Override
    public void contextInitialized(ServletContextEvent event) {
        if ("true".equalsIgnoreCase(System.getenv("REPAIR_SECURE_COOKIE"))) {
            event.getServletContext().getSessionCookieConfig().setSecure(true);
            LOG.info("Session cookie marked Secure (REPAIR_SECURE_COOKIE=true)");
        }
    }
}
