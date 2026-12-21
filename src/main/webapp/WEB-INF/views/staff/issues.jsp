<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <h1>${mine ? 'My issues' : 'All issues'}</h1>
        <p class="muted">${mine ? 'The repairs you are holding right now.' : 'Most urgent first, then oldest first. Claim one to start working on it.'}</p>
    </div>
</div>

<form class="filters" method="get" action="${ctx}/app/issues">
    <c:if test="${mine}"><input type="hidden" name="mine" value="1"></c:if>
    <div class="field">
    <label for="status">Status</label>
    <select id="status" name="status">
        <option value="">All</option>
        <c:forEach var="s" items="${statuses}">
            <option value="${s}" ${selectedStatus == s ? 'selected' : ''}><c:out value="${s.label}"/></option>
        </c:forEach>
    </select>
    </div>
    <div class="field">
    <label for="category">Category</label>
    <select id="category" name="category">
        <option value="">All</option>
        <c:forEach var="category" items="${categories}">
            <option value="${category.id}" ${selectedCategory == category.id ? 'selected' : ''}><c:out value="${category.name}"/></option>
        </c:forEach>
    </select>
    </div>
    <button type="submit">Apply filters</button>
</form>

<c:choose>
    <c:when test="${empty issues}">
        <div class="empty"><span class="emoji">🌤️</span><strong>Nothing here</strong>No issue matches these filters. Try another status or category.</div>
    </c:when>
    <c:otherwise>
        <div class="table-wrap">
        <table>
            <thead>
            <tr><th>Problem</th><th>Category</th><th>Priority</th><th>Status</th><th>Held by</th><th>Age</th><th></th></tr>
            </thead>
            <tbody>
            <c:forEach var="issue" items="${issues}">
                <tr>
                    <td>
                        <a href="${ctx}/app/issues/detail?id=${issue.id}"><c:out value="${issue.title}"/></a>
                        <div class="muted small"><c:out value="${issue.location}"/></div>
                    </td>
                    <td><c:out value="${issue.category}"/></td>
                    <td><span class="priority priority-${issue.priority}"><c:out value="${issue.priority.label}"/></span></td>
                    <td><span class="status status-${issue.status}"><c:out value="${issue.status.label}"/></span></td>
                    <td><c:out value="${empty issue.claimedByName ? '-' : issue.claimedByName}"/></td>
                    <td><c:out value="${issue.age}"/></td>
                    <td>
                        <c:if test="${issue.claimable}">
                            <form class="inline" method="post" action="${ctx}/app/issues/claim">
                                <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                                <input type="hidden" name="id" value="${issue.id}">
                                <button type="submit" class="small">Claim</button>
                            </form>
                        </c:if>
                    </td>
                </tr>
            </c:forEach>
            </tbody>
        </table>
        </div>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
