<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <h1>Follow my request</h1>
        <p class="muted">Type the ticket code you got when you reported the problem.</p>
    </div>
</div>

<form class="search" method="get" action="${ctx}/track">
    <div class="field">
        <label for="code">Ticket code</label>
        <input id="code" name="code" type="text" maxlength="30" placeholder="CR-XXXX-XXXX" value="${fn:escapeXml(code)}"
               autocomplete="off" spellcheck="false" style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.05em">
    </div>
    <button type="submit">🔎 Find my request</button>
</form>

<c:if test="${not empty notFound}">
    <p class="error-box"><c:out value="${notFound}"/> Check the code and try again.</p>
</c:if>

<c:if test="${not empty tracking}">
    <section class="panel">
        <p><span class="ticket"><c:out value="${tracking.trackingCode}"/>
            <button type="button" class="secondary" data-copy="${fn:escapeXml(tracking.trackingCode)}">Copy</button></span></p>
        <h2><c:out value="${tracking.issue.title}"/></h2>
        <p>
            <span class="status status-${tracking.issue.status}"><c:out value="${tracking.issue.status.label}"/></span>
            <span class="priority priority-${tracking.issue.priority}"><c:out value="${tracking.issue.priority.label}"/></span>
        </p>
        <c:choose>
            <c:when test="${tracking.issue.status == 'REJECTED'}">
                <p class="muted">The association could not take this request. The history below says why.</p>
            </c:when>
            <c:otherwise>
                <c:set var="step" value="${tracking.issue.status == 'OPEN' ? 1 : tracking.issue.status == 'CLAIMED' ? 2
                        : tracking.issue.status == 'IN_PROGRESS' ? 3 : 4}"/>
                <ol class="progress" aria-label="Progress of the repair">
                    <c:forEach var="label" items="Reported,Taken by a technician,Work in progress,Repaired" varStatus="s">
                        <li class="${s.count <= step ? 'done' : ''}" ${s.count == step ? 'aria-current="step"' : ''}><c:out value="${label}"/></li>
                    </c:forEach>
                </ol>
            </c:otherwise>
        </c:choose>
        <dl class="facts">
            <dt>Category</dt><dd><c:out value="${tracking.issue.category}"/></dd>
            <dt>Location</dt><dd><c:out value="${tracking.issue.location}"/></dd>
            <dt>Reported</dt><dd><c:out value="${tracking.issue.reportedAt}"/> (<c:out value="${tracking.issue.age}"/> ago)</dd>
        </dl>

        <h3>History</h3>
        <ol class="history">
            <c:forEach var="entry" items="${tracking.history}">
                <li>
                    <span class="when"><c:out value="${entry.changedAt}"/></span>
                    <strong><c:out value="${entry.toStatus.label}"/></strong>
                    &middot; <c:out value="${entry.by}"/>
                    <c:if test="${not empty entry.note}">: <c:out value="${entry.note}"/></c:if>
                </li>
            </c:forEach>
        </ol>

        <c:if test="${not empty tracking.comments}">
            <h3>Messages from the repair team</h3>
            <c:forEach var="comment" items="${tracking.comments}">
                <blockquote class="comment">
                    <span class="meta">🧑‍🔧 Repair team &middot; <c:out value="${comment.createdAt}"/></span>
                    <p><c:out value="${comment.body}"/></p>
                </blockquote>
            </c:forEach>
        </c:if>
    </section>
</c:if>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
