<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<h1>Welcome, <c:out value="${currentUser.fullName}"/></h1>
<p>You are logged in as <strong><c:out value="${currentUser.role}"/></strong>.</p>

<h2>Issues by status</h2>
<ul class="cards counts">
    <c:forEach var="entry" items="${counts}">
        <li class="card">
            <a href="${ctx}/app/issues?status=${entry.key}">
                <span class="count"><c:out value="${entry.value}"/></span>
                <span class="status status-${entry.key}"><c:out value="${entry.key.label}"/></span>
            </a>
        </li>
    </c:forEach>
</ul>

<div class="actions">
    <a class="button" href="${ctx}/app/issues?status=OPEN">Open issues to claim</a>
    <a class="button secondary" href="${ctx}/app/issues?mine=1">My issues</a>
    <c:if test="${currentUser.admin}">
        <a class="button secondary" href="${ctx}/app/admin/categories">Manage categories</a>
        <a class="button secondary" href="${ctx}/app/admin/accounts">Manage accounts</a>
    </c:if>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
