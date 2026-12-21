<%@ include file="/WEB-INF/views/fragments/header.jspf" %>

<div class="page-head">
    <div>
        <h1>Settings</h1>
        <p class="muted">Make the app comfortable for you, and keep your account safe.</p>
    </div>
</div>

<div class="settings-grid">
    <div>
        <section class="panel">
            <div class="profile">
                <span class="avatar" aria-hidden="true"><c:out value="${initial}"/></span>
                <div>
                    <h2 style="margin:0"><c:out value="${currentUser.fullName}"/></h2>
                    <span class="muted">@<c:out value="${currentUser.username}"/></span>
                    &middot; <span class="badge badge-on">${currentUser.admin ? 'Administrator' : 'Technician'}</span>
                </div>
            </div>
        </section>

        <section class="panel">
            <div class="panel-title" style="justify-content:space-between">
                <div class="panel-title"><span class="icon-badge" aria-hidden="true">🎨</span><h2 style="margin:0">Appearance</h2></div>
                <span class="saved-note" role="status">Saved ✓</span>
            </div>
            <p class="muted small" style="margin-top:.75rem">Saved in this browser and applied right away.</p>

            <fieldset>
                <legend>Theme</legend>
                <div class="segmented">
                    <label><input type="radio" name="theme" value="light" data-pref="theme"><span>☀️ Light</span></label>
                    <label><input type="radio" name="theme" value="dark" data-pref="theme"><span>🌙 Dark</span></label>
                    <label><input type="radio" name="theme" value="system" data-pref="theme"><span>💻 Same as my device</span></label>
                </div>
            </fieldset>

            <fieldset>
                <legend>Text size</legend>
                <div class="segmented">
                    <label><input type="radio" name="size" value="small" data-pref="size"><span style="font-size:.85rem">A Small</span></label>
                    <label><input type="radio" name="size" value="normal" data-pref="size"><span>A Normal</span></label>
                    <label><input type="radio" name="size" value="large" data-pref="size"><span style="font-size:1.1rem">A Large</span></label>
                </div>
            </fieldset>

            <div style="margin-top:1.25rem">
                <div class="switch-row">
                    <div><strong>Compact layout</strong><span class="muted">Less space between blocks, more on the screen.</span></div>
                    <label class="switch"><input type="checkbox" data-pref="density" data-on="compact" data-off="comfortable"
                                                 aria-label="Compact layout"><span></span></label>
                </div>
                <div class="switch-row">
                    <div><strong>Reduce animations</strong><span class="muted">Turn off movement and transitions.</span></div>
                    <label class="switch"><input type="checkbox" data-pref="motion" data-on="reduce" data-off="full"
                                                 aria-label="Reduce animations"><span></span></label>
                </div>
            </div>
        </section>
    </div>

    <section class="panel">
        <div class="panel-title"><span class="icon-badge" aria-hidden="true">🔒</span><h2 style="margin:0">Change my password</h2></div>
        <p class="muted small" style="margin-top:.75rem">Use 12 characters or more. A short sentence is easy to remember and hard to guess.</p>

        <form method="post" action="${ctx}/app/settings" novalidate autocomplete="off">
            <input type="hidden" name="_csrf" value="${fn:escapeXml(csrfToken)}">
            <%-- A hidden username lets password managers know which account this is. --%>
            <input type="text" name="username" value="${fn:escapeXml(currentUser.username)}" autocomplete="username" hidden>

            <label for="currentPassword">Current password</label>
            <div class="password-field">
                <input id="currentPassword" name="currentPassword" type="password" maxlength="72" autocomplete="current-password">
            </div>
            <c:if test="${not empty errors.currentPassword}">
                <span class="field-error"><c:out value="${errors.currentPassword}"/></span>
            </c:if>

            <label for="newPassword">New password</label>
            <div class="password-field">
                <input id="newPassword" name="newPassword" type="password" maxlength="72" autocomplete="new-password">
            </div>
            <c:if test="${not empty errors.newPassword}">
                <span class="field-error"><c:out value="${errors.newPassword}"/></span>
            </c:if>

            <label for="confirmPassword">Repeat the new password</label>
            <div class="password-field">
                <input id="confirmPassword" name="confirmPassword" type="password" maxlength="72" autocomplete="new-password">
            </div>
            <c:if test="${not empty errors.confirmPassword}">
                <span class="field-error"><c:out value="${errors.confirmPassword}"/></span>
            </c:if>

            <button type="submit">Update password</button>
        </form>
    </section>
</div>

<%@ include file="/WEB-INF/views/fragments/footer.jspf" %>
