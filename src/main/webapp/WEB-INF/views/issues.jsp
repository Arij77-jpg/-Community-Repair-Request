<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <h1>What&rsquo;s being fixed</h1>
        <p class="muted">Every problem reported by residents. Most urgent first, then oldest first. Personal details are never shown here.</p>
    </div>
    <a class="button" href="${ctx}/report" style="margin:0">📣 Report a problem</a>
</div>

<form class="filters" method="get" action="${pageContext.request.contextPath}/issues">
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
        </div>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
