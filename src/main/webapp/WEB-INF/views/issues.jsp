<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<h1>All reported issues</h1>
<p class="muted">Most urgent first, then oldest first. Personal details are never shown here.</p>

<form class="filters" method="get" action="${pageContext.request.contextPath}/issues">
    <label for="status">Status</label>
    <select id="status" name="status">
        <option value="">All</option>
        <c:forEach var="s" items="${statuses}">
            <option value="${s}" ${selectedStatus == s ? 'selected' : ''}><c:out value="${s.label}"/></option>
        </c:forEach>
    </select>
    <label for="category">Category</label>
    <select id="category" name="category">
        <option value="">All</option>
        <c:forEach var="category" items="${categories}">
            <option value="${category.id}" ${selectedCategory == category.id ? 'selected' : ''}><c:out value="${category.name}"/></option>
        </c:forEach>
    </select>
    <button type="submit">Filter</button>
</form>

<c:choose>
    <c:when test="${empty issues}">
        <p class="muted">No issue matches these filters.</p>
    </c:when>
    <c:otherwise>
        <table>
            <thead>
            <tr><th>Problem</th><th>Category</th><th>Location</th><th>Priority</th><th>Status</th><th>Age</th></tr>
            </thead>
            <tbody>
            <c:forEach var="issue" items="${issues}">
                <tr>
                    <td><c:out value="${issue.title}"/></td>
                    <td><c:out value="${issue.category}"/></td>
                    <td><c:out value="${issue.location}"/></td>
                    <td><span class="priority priority-${issue.priority}"><c:out value="${issue.priority.label}"/></span></td>
                    <td><span class="status status-${issue.status}"><c:out value="${issue.status.label}"/></span></td>
                    <td><c:out value="${issue.age}"/></td>
                </tr>
            </c:forEach>
            </tbody>
        </table>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
