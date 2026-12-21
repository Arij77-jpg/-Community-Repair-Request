<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div class="greeting">
        <span class="avatar" aria-hidden="true"><c:out value="${initial}"/></span>
        <div>
            <h1><span data-greeting>Hello</span>, <c:out value="${currentUser.fullName}"/> 👋</h1>
            <p class="muted">Thanks for keeping the neighbourhood in good shape. Here is where things stand today.</p>
        </div>
    </div>
    <span class="badge badge-on">${currentUser.admin ? 'Administrator' : 'Technician'}</span>
</div>

<h2>Issues by status</h2>
<ul class="cards counts">
    <c:forEach var="entry" items="${counts}">
        <li class="card">
            <a href="${ctx}/app/issues?status=${entry.key}">
                <span class="count"><c:out value="${entry.value}"/></span>
                <span><span class="status status-${entry.key}"><c:out value="${entry.key.label}"/></span></span>
            </a>
        </li>
    </c:forEach>
</ul>

<h2 style="margin-top:2.5rem">Quick actions</h2>
<div class="actions">
    <a class="button" href="${ctx}/app/issues?status=OPEN">🙋 Open issues to claim</a>
    <a class="button secondary" href="${ctx}/app/issues?mine=1">🧰 My issues</a>
    <c:if test="${currentUser.admin}">
        <a class="button secondary" href="${ctx}/app/admin/categories">🏷️ Manage categories</a>
        <a class="button secondary" href="${ctx}/app/admin/accounts">👥 Manage accounts</a>
    </c:if>
    <a class="button secondary" href="${ctx}/app/settings">⚙ Settings</a>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
