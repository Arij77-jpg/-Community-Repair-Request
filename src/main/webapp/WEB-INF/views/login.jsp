<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<section class="panel narrow">
    <h1>Staff login</h1>

    <c:if test="${param.loggedOut == '1'}">
        <p class="flash">You have been logged out.</p>
    </c:if>
    <c:if test="${not empty loginError}">
        <p class="error-box"><c:out value="${loginError}"/></p>
    </c:if>

    <form method="post" action="${pageContext.request.contextPath}/login" novalidate>
        <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">

        <label for="username">Username</label>
        <input id="username" name="username" type="text" autocomplete="username"
               value="${fn:escapeXml(username)}" autofocus>
        <c:if test="${not empty errors.username}">
            <span class="field-error"><c:out value="${errors.username}"/></span>
        </c:if>

        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password">
        <c:if test="${not empty errors.password}">
            <span class="field-error"><c:out value="${errors.password}"/></span>
        </c:if>

        <button type="submit">Log in</button>
    </form>
</section>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
