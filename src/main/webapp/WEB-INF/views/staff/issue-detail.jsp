<%@ include file="/WEB-INF/views/fragments/header.jspf" %>
<c:set var="issue" value="${detail.issue}"/>

<a class="back" href="${ctx}/app/issues">&larr; All issues</a>
<h1><c:out value="${issue.title}"/></h1>
<p>
    <span class="status status-${issue.status}"><c:out value="${issue.status.label}"/></span>
    <span class="priority priority-${issue.priority}"><c:out value="${issue.priority.label}"/></span>
    <span class="ticket"><c:out value="${issue.trackingCode}"/>
        <button type="button" class="secondary" data-copy="${fn:escapeXml(issue.trackingCode)}">Copy</button></span>
</p>

<div class="two-columns">
    <div>
        <section class="panel">
            <dl class="facts">
                <dt>Category</dt><dd><c:out value="${issue.category}"/></dd>
                <dt>Location</dt><dd><c:out value="${issue.location}"/></dd>
                <dt>Reported</dt><dd><c:out value="${issue.reportedAt}"/> (<c:out value="${issue.age}"/> ago)</dd>
                <dt>Held by</dt>
                <dd>
                    <c:choose>
                        <c:when test="${empty issue.claimedByName}">Nobody</c:when>
                        <c:otherwise><c:out value="${issue.claimedByName}"/> since <c:out value="${issue.claimedAt}"/></c:otherwise>
                    </c:choose>
                </dd>
                <dt>Reporter</dt>
                <dd>
                    <c:out value="${empty issue.reporterName ? 'Not given' : issue.reporterName}"/>
                    <c:if test="${not empty issue.reporterContact}"> &middot; <c:out value="${issue.reporterContact}"/></c:if>
                    <span class="muted small">(private)</span>
                </dd>
            </dl>
            <h3>Description</h3>
            <p class="pre"><c:out value="${issue.description}"/></p>
        </section>

        <section class="panel">
            <h2>History</h2>
            <ol class="history">
                <c:forEach var="entry" items="${detail.history}">
                    <li>
                        <span class="when"><c:out value="${entry.changedAt}"/></span>
                        <c:if test="${not empty entry.fromStatus}"><c:out value="${entry.fromStatus.label}"/> &rarr;</c:if>
                        <strong><c:out value="${entry.toStatus.label}"/></strong>
                        &middot; <c:out value="${entry.by}"/>
                        <c:if test="${not empty entry.note}">: <c:out value="${entry.note}"/></c:if>
                    </li>
                </c:forEach>
            </ol>
        </section>

        <section class="panel">
            <h2>Comments</h2>
            <c:if test="${empty detail.comments}"><p class="muted">No comment yet. A short note helps the resident know what&rsquo;s happening.</p></c:if>
            <c:forEach var="comment" items="${detail.comments}">
                <blockquote class="comment ${comment.internal ? 'internal' : ''}">
                    <span class="meta"><c:out value="${comment.author}"/> &middot; <c:out value="${comment.createdAt}"/>
                        <c:if test="${comment.internal}"> &middot; internal</c:if></span>
                    <p class="pre"><c:out value="${comment.body}"/></p>
                </blockquote>
            </c:forEach>

            <c:if test="${detail.canComment}">
                <form method="post" action="${ctx}/app/issues/detail" novalidate>
                    <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                    <input type="hidden" name="id" value="${issue.id}">
                    <label for="body">Add a comment</label>
                    <textarea id="body" name="body" rows="3" maxlength="1000"><c:out value="${commentBody}"/></textarea>
                    <c:if test="${not empty errors.body}">
                        <span class="field-error"><c:out value="${errors.body}"/></span>
                    </c:if>
                    <label class="choice"><input type="checkbox" name="internal"> 🔒 Internal (staff only, hidden from the resident)</label>
                    <button type="submit">Add comment</button>
                </form>
            </c:if>
        </section>
    </div>

    <aside>
        <c:if test="${issue.claimable}">
            <section class="panel">
                <h2>Claim</h2>
                <p class="muted">Nobody holds this issue yet.</p>
                <form method="post" action="${ctx}/app/issues/claim">
                    <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                    <input type="hidden" name="id" value="${issue.id}">
                    <input type="hidden" name="back" value="detail">
                    <button type="submit">Claim this issue</button>
                </form>
            </section>
        </c:if>

        <c:if test="${not empty detail.nextStatuses}">
            <section class="panel">
                <h2>Change status</h2>
                <form method="post" action="${ctx}/app/issues/status">
                    <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                    <input type="hidden" name="id" value="${issue.id}">
                    <input type="hidden" name="version" value="${issue.version}">
                    <label for="note">Note <span class="muted">(optional, shown in the history)</span></label>
                    <input id="note" name="note" type="text" maxlength="255">
                    <c:forEach var="next" items="${detail.nextStatuses}">
                        <button type="submit" name="status" value="${next}"
                                class="${next == 'REJECTED' ? 'danger' : ''}">Mark as <c:out value="${next.label}"/></button>
                    </c:forEach>
                </form>
            </section>
        </c:if>

        <c:if test="${detail.canAssign}">
            <section class="panel">
                <h2>Assign <span class="muted small">(admin)</span></h2>
                <form method="post" action="${ctx}/app/admin/issues/assign">
                    <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                    <input type="hidden" name="id" value="${issue.id}">
                    <input type="hidden" name="version" value="${issue.version}">
                    <label for="technicianId">Technician</label>
                    <select id="technicianId" name="technicianId">
                        <c:forEach var="tech" items="${technicians}">
                            <option value="${tech.id}" ${tech.id == issue.claimedById ? 'selected' : ''}><c:out value="${tech.fullName}"/></option>
                        </c:forEach>
                    </select>
                    <button type="submit">${empty issue.claimedByName ? 'Assign' : 'Reassign'}</button>
                </form>
            </section>
        </c:if>

        <c:if test="${detail.canRelease}">
            <section class="panel">
                <h2>Release <span class="muted small">(admin)</span></h2>
                <p class="muted">Takes the issue back to Open, with no holder.</p>
                <form method="post" action="${ctx}/app/admin/issues/release">
                    <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
                    <input type="hidden" name="id" value="${issue.id}">
                    <input type="hidden" name="version" value="${issue.version}">
                    <button type="submit" class="secondary">Release</button>
                </form>
            </section>
        </c:if>
    </aside>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
