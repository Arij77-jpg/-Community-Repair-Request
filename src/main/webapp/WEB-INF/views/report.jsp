<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <span class="eyebrow">Takes about a minute</span>
        <h1>Report a problem</h1>
        <p class="muted">No account needed. You&rsquo;ll get a ticket code to follow your request.</p>
    </div>
</div>

<div class="two-columns">
<section class="panel">
    <form method="post" action="${ctx}/report" novalidate>
        <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">

        <label for="categoryId">Category</label>
        <select id="categoryId" name="categoryId">
            <option value="">Choose...</option>
            <c:forEach var="category" items="${categories}">
                <option value="${category.id}" ${form.categoryId == category.id ? 'selected' : ''}>
                    <c:out value="${category.name}"/>
                </option>
            </c:forEach>
        </select>
        <c:if test="${not empty errors.categoryId}">
            <span class="field-error"><c:out value="${errors.categoryId}"/></span>
        </c:if>

        <label for="title">Short title</label>
        <input id="title" name="title" type="text" maxlength="120" placeholder="e.g. Street lamp off since Monday"
               value="${fn:escapeXml(form.title)}">
        <c:if test="${not empty errors.title}">
            <span class="field-error"><c:out value="${errors.title}"/></span>
        </c:if>

        <label for="location">Location</label>
        <input id="location" name="location" type="text" maxlength="200" placeholder="12 Rue des Oliviers, near the school"
               value="${fn:escapeXml(form.location)}">
        <c:if test="${not empty errors.location}">
            <span class="field-error"><c:out value="${errors.location}"/></span>
        </c:if>

        <label for="description">Description</label>
        <span class="hint">What did you see? Since when? Anything that helps the technician find it.</span>
        <textarea id="description" name="description" rows="5" maxlength="2000"><c:out value="${form.description}"/></textarea>
        <c:if test="${not empty errors.description}">
            <span class="field-error"><c:out value="${errors.description}"/></span>
        </c:if>

        <fieldset>
            <legend>How urgent is it?</legend>
            <div class="segmented">
            <c:forEach var="p" items="${priorities}">
                <label>
                    <input type="radio" name="priority" value="${p}" ${form.priority == p ? 'checked' : ''}>
                    <span><c:out value="${p.label}"/></span>
                </label>
            </c:forEach>
            </div>
            <c:if test="${not empty errors.priority}">
                <span class="field-error"><c:out value="${errors.priority}"/></span>
            </c:if>
        </fieldset>

        <label for="reporterName">Your name <span class="muted">(optional, seen by the repair team only)</span></label>
        <input id="reporterName" name="reporterName" type="text" maxlength="100"
               value="${fn:escapeXml(form.reporterName)}">
        <c:if test="${not empty errors.reporterName}">
            <span class="field-error"><c:out value="${errors.reporterName}"/></span>
        </c:if>

        <label for="reporterContact">Phone or e-mail <span class="muted">(optional, seen by the repair team only)</span></label>
        <input id="reporterContact" name="reporterContact" type="text" maxlength="120"
               value="${fn:escapeXml(form.reporterContact)}">
        <c:if test="${not empty errors.reporterContact}">
            <span class="field-error"><c:out value="${errors.reporterContact}"/></span>
        </c:if>

        <button type="submit">📣 Send the report</button>
    </form>
</section>

<aside>
    <section class="panel">
        <div class="panel-title"><span class="icon-badge" aria-hidden="true">💬</span><h2 style="margin:0">Good to know</h2></div>
        <ul class="muted" style="padding-left:1.1rem;margin:1rem 0 0">
            <li>Your name and contact are <strong>only seen by the repair team</strong>, never on the public list.</li>
            <li>Choose <em>Urgent</em> only for danger: exposed cables, flooding, a hole in the road.</li>
            <li>Keep the ticket code you get: it is the only way to follow your request.</li>
        </ul>
    </section>
</aside>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
