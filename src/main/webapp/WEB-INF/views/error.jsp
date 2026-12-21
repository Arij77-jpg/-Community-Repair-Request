<%@ page isErrorPage="true" %>
<%@ include file="/WEB-INF/views/fragments/header.jspf" %>
<c:set var="status" value="${requestScope['jakarta.servlet.error.status_code']}"/>

<section class="panel narrow" style="text-align:center">
    <div style="font-size:3rem" aria-hidden="true">${status == 404 ? '🧭' : status == 403 ? '🔒' : '🔧'}</div>
    <c:choose>
        <c:when test="${status == 400}">
            <h1>Bad request</h1>
            <p>The request could not be understood. Check what you entered and try again.</p>
        </c:when>
        <c:when test="${status == 403}">
            <h1>Not allowed</h1>
            <p>
                <c:out value="${empty requestScope['jakarta.servlet.error.message']
                        ? 'You do not have permission to do this.'
                        : requestScope['jakarta.servlet.error.message']}"/>
            </p>
        </c:when>
        <c:when test="${status == 404}">
            <h1>Page not found</h1>
            <p>
                <c:out value="${empty requestScope['jakarta.servlet.error.message']
                        ? 'This page does not exist.'
                        : requestScope['jakarta.servlet.error.message']}"/>
            </p>
        </c:when>
        <c:when test="${status == 405}">
            <h1>Not allowed</h1>
            <p>This page cannot be used that way.</p>
        </c:when>
        <c:otherwise>
            <h1>Something went wrong</h1>
            <p>An unexpected error occurred. It has been logged. Please try again later.</p>
        </c:otherwise>
    </c:choose>
    <a class="button" href="${pageContext.request.contextPath}/">Back to the home page</a>
</section>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
