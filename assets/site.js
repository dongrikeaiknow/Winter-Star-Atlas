/* 冬日星图 · 站点页面的通用交互：主题切换与移动端导航。 */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'nbu-theme';

  function syncThemeButtons() {
    var dark = root.dataset.theme === 'dark';
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var label = dark ? '切换到浅色模式' : '切换到深色模式';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
  }

  function toggleTheme() {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) { /* 无痕模式或本地文件环境可能不允许写入，忽略即可。 */ }
    syncThemeButtons();
    document.dispatchEvent(new CustomEvent('nbu:themechange', { detail: { theme: next } }));
  }

  var nav = document.getElementById('site-menu');
  var navToggle = document.querySelector('[data-nav-toggle]');

  function setNav(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;

    var themeButton = target.closest('[data-theme-toggle]');
    if (themeButton) {
      toggleTheme();
      return;
    }

    if (navToggle && target.closest('[data-nav-toggle]')) {
      setNav(!nav.classList.contains('is-open'));
      return;
    }

    if (nav && nav.classList.contains('is-open')) {
      if (target.closest('#site-menu a')) {
        setNav(false);
      } else if (!target.closest('#site-menu')) {
        setNav(false);
      }
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      setNav(false);
    }
  });

  syncThemeButtons();
})();
