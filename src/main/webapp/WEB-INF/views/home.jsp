<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<section class="hero">
    <span class="eyebrow">Your neighbourhood, looked after</span>
    <h1>Something broken near you? Tell us, we&rsquo;ll fix it together.</h1>
    <p class="lead">
        A street lamp that stays dark, a leaking pipe, a pothole on the way to school&hellip;
        Report it in a minute, no account needed. Our volunteer technicians take it from there,
        and you can follow every step.
    </p>
    <div class="actions">
        <a class="button" href="${ctx}/report">📣 Report a problem</a>
        <a class="button secondary" href="${ctx}/track">🔎 Follow my request</a>
        <a class="button secondary" href="${ctx}/issues">See what&rsquo;s being fixed</a>
    </div>
    <span class="hero-art" aria-hidden="true">🛠️</span>
</section>

<ul class="stats" aria-label="Where things stand">
    <li><span class="count" data-count>${stats.waiting}</span><span class="muted">waiting for a technician</span></li>
    <li><span class="count" data-count>${stats.inProgress}</span><span class="muted">being repaired</span></li>
    <li><span class="count" data-count>${stats.repaired}</span><span class="muted">repaired</span></li>
</ul>

<h2>How it works</h2>
<ol class="steps">
    <li><strong>Tell us what&rsquo;s wrong</strong><span>Where it is, what you saw, how urgent it feels.</span></li>
    <li><strong>Keep your ticket code</strong><span>You get a code like CR-7K2P-9QXM. No sign-up, no e-mail required.</span></li>
    <li><strong>Watch it get fixed</strong><span>A technician claims it, works on it, and leaves you a note when it&rsquo;s done.</span></li>
</ol>

<h2>What we repair</h2>
<c:choose>
    <c:when test="${empty categories}">
        <div class="empty"><span class="emoji">🧰</span><strong>No categories yet</strong>The team is still setting things up.</div>
    </c:when>
    <c:otherwise>
        <ul class="cards">
            <c:forEach var="category" items="${categories}">
                <c:set var="catName" value="${category.name}"/>
                <%@ include file="/WEB-INF/views/fragments/category-emoji.jspf" %>
                <li class="card">
                    <span class="emoji" aria-hidden="true">${emoji}</span>
                    <strong><c:out value="${category.name}"/></strong>
                    <span class="muted"><c:out value="${category.description}"/></span>
                </li>
            </c:forEach>
        </ul>
    </c:otherwise>
</c:choose>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
