<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <h1>What&rsquo;s being fixed</h1>
        <p class="muted">Every problem reported by residents. Most urgent first, then oldest first. Personal details are never shown here.</p>
    </div>
    <a class="button" href="${ctx}/report" style="margin:0">📣 Report a problem</a>
</div>

<form class="filters" method="get" action="${ctx}/issues">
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
        <div class="quick-search" data-quick-search hidden>
            <label for="quick">Search in this list</label>
            <input id="quick" type="text" placeholder="A street, a problem&hellip;" autocomplete="off">
        </div>
        <ul class="cards issue-cards">
            <c:forEach var="issue" items="${issues}">
                <c:set var="catName" value="${issue.category}"/>
                <%@ include file="/WEB-INF/views/fragments/category-emoji.jspf" %>
                <li class="card" data-searchable>
                    <div class="card-top">
                        <span class="emoji" aria-hidden="true">${emoji}</span>
                        <span class="status status-${issue.status}"><c:out value="${issue.status.label}"/></span>
                    </div>
                    <strong><c:out value="${issue.title}"/></strong>
                    <span class="muted">📍 <c:out value="${issue.location}"/></span>
                    <div class="card-bottom">
                        <span class="priority priority-${issue.priority}"><c:out value="${issue.priority.label}"/></span>
                        <span class="muted small"><c:out value="${issue.category}"/> &middot; <c:out value="${issue.age}"/></span>
                    </div>
                </li>
            </c:forEach>
        </ul>
        <p class="muted" data-no-match role="status" hidden>Nothing in this list matches your search.</p>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
