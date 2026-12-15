<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<h1>Welcome, <c:out value="${currentUser.fullName}"/></h1>
<p>You are logged in as <strong><c:out value="${currentUser.role}"/></strong>.</p>

<c:choose>
    <c:when test="${currentUser.admin}">
        <p>As an administrator you can <a href="${pageContext.request.contextPath}/app/admin/categories">manage categories</a>.</p>
    </c:when>
    <c:otherwise>
        <p class="muted">The issue list and claiming arrive in the next step of the project.</p>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
