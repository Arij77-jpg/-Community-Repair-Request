package com.communityrepair.web.filter;

import com.communityrepair.model.Role;
import com.communityrepair.security.CurrentUser;
import com.communityrepair.service.AuthService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.PrintWriter;
import java.io.StringWriter;

import static com.communityrepair.testsupport.TestData.user;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Protects "disabled means out": a session opened before the disable stops at its next request, web and API. */
@ExtendWith(MockitoExtension.class)
class ActiveAccountFilterTest {

    @Mock
    AuthService authService;
    @Mock
    HttpServletRequest req;
    @Mock
    HttpServletResponse resp;
    @Mock
    HttpSession session;
    @Mock
    FilterChain chain;

    private final CurrentUser currentUser = new CurrentUser();
    private final ActiveAccountFilter filter = new ActiveAccountFilter();

    @BeforeEach
    void wire() {
        filter.authService = authService;
        filter.currentUser = currentUser;
    }

    @Test
    void anActiveAccountPasses() throws Exception {
        currentUser.login(user(10, "tech1", Role.TECHNICIAN));
        when(authService.isActive(10L)).thenReturn(true);

        filter.doFilter(req, resp, chain);

        verify(chain).doFilter(req, resp);
        assertTrue(currentUser.isLoggedIn());
    }

    @Test
    void aVisitorPassesWithoutADatabaseLookup() throws Exception {
        filter.doFilter(req, resp, chain);

        verify(chain).doFilter(req, resp);
        verifyNoInteractions(authService);
    }

    @Test
    void aDisabledAccountIsSentToTheLoginPage() throws Exception {
        disabledUserAsksFor("/repair/app/issues");

        filter.doFilter(req, resp, chain);

        verify(session).invalidate();
        verify(resp).sendRedirect("/repair/login?disabled=1");
        verify(chain, never()).doFilter(any(), any());
        assertFalse(currentUser.isLoggedIn());
    }

    @Test
    void aDisabledAccountGetsA401OnTheApi() throws Exception {
        disabledUserAsksFor("/repair/api/issues/1/claim");
        StringWriter body = new StringWriter();
        when(resp.getWriter()).thenReturn(new PrintWriter(body));

        filter.doFilter(req, resp, chain);

        verify(session).invalidate();
        verify(resp).setStatus(401);
        assertTrue(body.toString().contains("This account has been disabled."));
        verify(chain, never()).doFilter(any(), any());
    }

    private void disabledUserAsksFor(String uri) {
        currentUser.login(user(10, "tech1", Role.TECHNICIAN));
        when(authService.isActive(10L)).thenReturn(false);
        when(req.getSession(false)).thenReturn(session);
        when(req.getContextPath()).thenReturn("/repair");
        when(req.getRequestURI()).thenReturn(uri);
    }
}
