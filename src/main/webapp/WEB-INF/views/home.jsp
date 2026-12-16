<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<h1>Report a repair in your neighbourhood</h1>
<p class="lead">
    Broken street lamp, leaking pipe, pothole? Tell the association, get a ticket code, and follow the repair.
</p>

<div class="actions">
    <a class="button" href="${pageContext.request.contextPath}/report">Report a problem</a>
    <a class="button secondary" href="${pageContext.request.contextPath}/track">Follow my request</a>
    <a class="button secondary" href="${pageContext.request.contextPath}/issues">See all issues</a>
</div>

<h2>What we repair</h2>
<c:choose>
    <c:when test="${empty categories}">
        <p class="muted">No categories yet.</p>
    </c:when>
    <c:otherwise>
        <ul class="cards">
            <c:forEach var="category" items="${categories}">
                <li class="card">
                    <strong><c:out value="${category.name}"/></strong>
                    <span class="muted"><c:out value="${category.description}"/></span>
                </li>
            </c:forEach>
        </ul>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
