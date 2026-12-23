<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<section class="panel narrow">
    <div class="panel-title"><span class="icon-badge" aria-hidden="true">🔑</span><h1>Welcome back</h1></div>
    <p class="muted">Staff and volunteer technicians only. Residents don&rsquo;t need an account:
        <a href="${ctx}/report">report a problem</a> directly.</p>

    <c:if test="${param.loggedOut == '1'}">
        <p class="flash" role="status">You have been logged out. See you soon!</p>
    </c:if>
    <c:if test="${param.disabled == '1'}">
        <p class="error-box" role="alert">This account has been disabled. Ask an administrator if this is a mistake.</p>
    </c:if>
    <c:if test="${not empty loginError}">
        <p class="error-box" role="alert"><c:out value="${loginError}"/></p>
    </c:if>

    <form method="post" action="${ctx}/login" novalidate>
        <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">

        <label for="username">Username</label>
        <input id="username" name="username" type="text" autocomplete="username"
               value="${fn:escapeXml(username)}" autofocus>
        <c:if test="${not empty errors.username}">
            <span class="field-error"><c:out value="${errors.username}"/></span>
        </c:if>

        <label for="password">Password</label>
        <div class="password-field">
            <input id="password" name="password" type="password" autocomplete="current-password">
        </div>
        <c:if test="${not empty errors.password}">
            <span class="field-error"><c:out value="${errors.password}"/></span>
        </c:if>

        <button type="submit" style="width:100%">Log in</button>
    </form>
</section>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
