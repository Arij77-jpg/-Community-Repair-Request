<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head"><div><h1>Categories</h1><p class="muted">The kinds of problems residents can report.</p></div></div>

<div class="two-columns">
    <section class="panel">
        <h2>All categories</h2>
        <div class="table-wrap">
        <table>
            <thead>
            <tr><th>Name</th><th>Description</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
            <c:forEach var="category" items="${categories}">
                <tr>
                    <td><c:out value="${category.name}"/></td>
                    <td><c:out value="${category.description}"/></td>
                    <td>
                        <span class="badge ${category.active ? 'badge-on' : 'badge-off'}">
                            ${category.active ? 'Active' : 'Inactive'}
                        </span>
                    </td>
                    <td class="row-actions">
                        <a class="button secondary small" href="${ctx}/app/admin/categories?edit=${category.id}">Edit</a>
                        <form method="post" action="${ctx}/app/admin/categories" class="inline">
                            <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                            <input type="hidden" name="categoryId" value="${category.id}">
                            <input type="hidden" name="action" value="${category.active ? 'disable' : 'enable'}">
                            <button type="submit" class="secondary small">${category.active ? 'Disable' : 'Enable'}</button>
                        </form>
                    </td>
                </tr>
            </c:forEach>
            </tbody>
        </table>
        </div>
    </section>

    <section class="panel">
        <h2>${empty editId ? 'New category' : 'Edit category'}</h2>
        <form method="post" action="${pageContext.request.contextPath}/app/admin/categories" novalidate>
            <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
            <input type="hidden" name="action" value="${empty editId ? 'create' : 'update'}">
            <c:if test="${not empty editId}"><input type="hidden" name="categoryId" value="${editId}"></c:if>

            <label for="name">Name</label>
            <input id="name" name="name" type="text" maxlength="60" value="${fn:escapeXml(form.name)}">
            <c:if test="${not empty errors.name}">
                <span class="field-error"><c:out value="${errors.name}"/></span>
            </c:if>

            <label for="description">Description <span class="muted">(optional)</span></label>
            <textarea id="description" name="description" rows="3" maxlength="255"><c:out value="${form.description}"/></textarea>
            <c:if test="${not empty errors.description}">
                <span class="field-error"><c:out value="${errors.description}"/></span>
            </c:if>

            <div class="actions" style="margin-top:1.25rem">
                <button type="submit">${empty editId ? 'Create' : 'Save changes'}</button>
                <c:if test="${not empty editId}"><a class="button secondary" href="${ctx}/app/admin/categories">Cancel</a></c:if>
            </div>
        </form>
    </section>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
