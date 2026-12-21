/* Loaded in <head>, before the page is drawn, so a saved theme never flashes. Preferences live in this
   browser only (localStorage): they are cosmetic and the server does not need them. */
(function () {
    var root = document.documentElement;
    function read(key, fallback) {
        try { return localStorage.getItem('cr.' + key) || fallback; } catch (e) { return fallback; }
    }
    var theme = read('theme', 'system');
    if (theme === 'system') {
        theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-size', read('size', 'normal'));
    root.setAttribute('data-density', read('density', 'comfortable'));
    root.setAttribute('data-motion', read('motion', 'full'));
})();
