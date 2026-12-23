/* Small touches only: the pages work without JavaScript. */
(function () {
    'use strict';
    var root = document.documentElement;

    function store(key, value) {
        try { localStorage.setItem('cr.' + key, value); } catch (e) { /* private mode: keep it for this page */ }
    }
    function stored(key, fallback) {
        try { return localStorage.getItem('cr.' + key) || fallback; } catch (e) { return fallback; }
    }
    function applyTheme(choice) {
        var dark = choice === 'dark' || (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        root.setAttribute('data-theme', dark ? 'dark' : 'light');
    }

    // Mobile menu
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('main-nav');
    if (toggle && nav) {
        toggle.addEventListener('click', function () {
            var open = nav.classList.toggle('open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    }

    // Greeting that follows the time of day
    document.querySelectorAll('[data-greeting]').forEach(function (el) {
        var h = new Date().getHours();
        el.textContent = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    });

    // Success messages fade away after a while
    document.querySelectorAll('.flash').forEach(function (el) {
        setTimeout(function () { el.classList.add('hide'); }, 6000);
    });

    // Show / hide password
    document.querySelectorAll('.password-field').forEach(function (wrap) {
        var input = wrap.querySelector('input');
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'reveal';
        button.textContent = 'Show';
        button.setAttribute('aria-label', 'Show password');
        button.addEventListener('click', function () {
            var hidden = input.type === 'password';
            input.type = hidden ? 'text' : 'password';
            button.textContent = hidden ? 'Hide' : 'Show';
        });
        wrap.appendChild(button);
    });

    // Characters left on long text fields
    document.querySelectorAll('textarea[maxlength], input[data-count][maxlength]').forEach(function (field) {
        var label = document.querySelector('label[for="' + field.id + '"]');
        if (!label) return;
        var counter = document.createElement('span');
        counter.className = 'counter';
        label.appendChild(counter);
        function update() { counter.textContent = field.value.length + ' / ' + field.maxLength; }
        field.addEventListener('input', update);
        update();
    });

    // Home page: the figures count up from 0 (the real value is already in the page)
    var calm = root.getAttribute('data-motion') === 'reduce'
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-count]').forEach(function (el) {
        var target = parseInt(el.textContent, 10);
        if (calm || !target) return;
        var start = null;
        function tick(now) {
            if (start === null) start = now;
            var done = Math.min((now - start) / 700, 1);
            el.textContent = Math.round(target * done);
            if (done < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    });

    // Public list: filter the cards already on the page while typing
    var quick = document.querySelector('[data-quick-search]');
    if (quick) {
        quick.hidden = false;
        var noMatch = document.querySelector('[data-no-match]');
        quick.querySelector('input').addEventListener('input', function (event) {
            var wanted = event.target.value.trim().toLowerCase();
            var shown = 0;
            document.querySelectorAll('[data-searchable]').forEach(function (card) {
                card.hidden = card.textContent.toLowerCase().indexOf(wanted) === -1;
                if (!card.hidden) shown++;
            });
            noMatch.hidden = shown > 0;
        });
    }

    // Copy a ticket code
    document.querySelectorAll('[data-copy]').forEach(function (button) {
        button.addEventListener('click', function () {
            if (!navigator.clipboard) return;
            navigator.clipboard.writeText(button.getAttribute('data-copy')).then(function () {
                var old = button.textContent;
                button.textContent = 'Copied ✓';
                setTimeout(function () { button.textContent = old; }, 1600);
            });
        });
    });

    // One click is enough: avoid double submits on slow networks
    document.querySelectorAll('form[method="post"]').forEach(function (form) {
        form.addEventListener('submit', function (event) {
            var button = event.submitter;
            if (button && button.tagName === 'BUTTON') {
                setTimeout(function () { button.disabled = true; }, 0);
            }
        });
    });

    // Settings page: display preferences, applied at once and saved in this browser
    var note = document.querySelector('.saved-note');
    function saved() {
        if (!note) return;
        note.classList.add('show');
        clearTimeout(saved.timer);
        saved.timer = setTimeout(function () { note.classList.remove('show'); }, 1500);
    }
    document.querySelectorAll('[data-pref]').forEach(function (input) {
        var key = input.getAttribute('data-pref');
        var defaults = { theme: 'system', size: 'normal', density: 'comfortable', motion: 'full' };
        var current = stored(key, defaults[key]);
        if (input.type === 'radio') {
            input.checked = input.value === current;
        } else if (input.type === 'checkbox') {
            input.checked = current === input.getAttribute('data-on');
        }
        input.addEventListener('change', function () {
            var value = input.type === 'checkbox'
                ? (input.checked ? input.getAttribute('data-on') : input.getAttribute('data-off'))
                : input.value;
            store(key, value);
            if (key === 'theme') applyTheme(value); else root.setAttribute('data-' + key, value);
            saved();
        });
    });
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
            if (stored('theme', 'system') === 'system') applyTheme('system');
        });
    }
})();
