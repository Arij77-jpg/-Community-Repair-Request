<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head"><div><h1>Accounts</h1><p class="muted">Who can log in. Accounts are disabled, never deleted, so the history stays readable.</p></div></div>

<div class="two-columns">
    <section class="panel">
        <h2>All accounts</h2>
        <div class="table-wrap">
        <table>
            <thead>
            <tr><th>Username</th><th>Name</th><th>Role</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
            <c:forEach var="account" items="${accounts}">
                <tr>
                    <td><c:out value="${account.username}"/></td>
                    <td><c:out value="${account.fullName}"/></td>
                    <td><c:out value="${account.role}"/></td>
                    <td>
                        <span class="badge ${account.active ? 'badge-on' : 'badge-off'}">
                            ${account.active ? 'Active' : 'Disabled'}
                        </span>
                    </td>
                    <td>
                        <c:if test="${account.id != currentUser.id}">
                            <form method="post" action="${ctx}/app/admin/accounts" class="inline">
                                <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                                <input type="hidden" name="userId" value="${account.id}">
                                <input type="hidden" name="action" value="${account.active ? 'disable' : 'enable'}">
                                <button type="submit" class="secondary small">${account.active ? 'Disable' : 'Enable'}</button>
                            </form>
                        </c:if>
                    </td>
                </tr>
            </c:forEach>
            </tbody>
        </table>
        </div>
    </section>

    <section class="panel">
        <h2>New technician</h2>
        <form method="post" action="${ctx}/app/admin/accounts" novalidate autocomplete="off">
            <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
            <input type="hidden" name="action" value="create">

            <label for="username">Username</label>
            <input id="username" name="username" type="text" maxlength="50" value="${fn:escapeXml(form.username)}">
            <c:if test="${not empty errors.username}">
                <span class="field-error"><c:out value="${errors.username}"/></span>
            </c:if>

            <label for="fullName">Full name</label>
            <input id="fullName" name="fullName" type="text" maxlength="100" value="${fn:escapeXml(form.fullName)}">
            <c:if test="${not empty errors.fullName}">
                <span class="field-error"><c:out value="${errors.fullName}"/></span>
            </c:if>

            <label for="password">Password <span class="muted">(12 characters or more)</span></label>
            <div class="password-field"><input id="password" name="password" type="password" maxlength="72" autocomplete="new-password"></div>
            <c:if test="${not empty errors.password}">
                <span class="field-error"><c:out value="${errors.password}"/></span>
            </c:if>

            <button type="submit">Create</button>
        </form>
    </section>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
