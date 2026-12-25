/* ============================================================
   冬日星图 · 手记大计划
   仅服务计划长文页：阅读进度、章节目录、附录展开与代码复制。
   不引入任何外部依赖，可直接本地打开。
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 阅读进度条 ---------- */
  var bar = document.getElementById('plan-progress-bar');
  function updateProgress() {
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
  }

  /* ---------- 章节与附录目录 ---------- */
  var tocSelector = '.plan-toc a[href^="#"], .plan-mobile-toc a[href^="#"]';
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(tocSelector));
  var targets = [];
  var seen = Object.create(null);
  tocLinks.forEach(function (link) {
    var id;
    try { id = decodeURIComponent(link.hash.slice(1)); } catch (e) { return; }
    var el = document.getElementById(id);
    if (!el || seen[id]) return;
    seen[id] = true;
    targets.push({ id: id, el: el });
  });

  function idFromHash(hash) {
    if (!hash || hash.charAt(0) !== '#') return '';
    try { return decodeURIComponent(hash.slice(1)); } catch (e) { return hash.slice(1); }
  }

  function updateActive() {
    if (!targets.length) return;
    var activeId = '';
    for (var i = 0; i < targets.length; i++) {
      var top = targets[i].el.getBoundingClientRect().top;
      if (top <= 148) activeId = targets[i].id;
      else break;
    }
    var doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 3) {
      activeId = targets[targets.length - 1].id;
    }
    tocLinks.forEach(function (link) {
      var on = idFromHash(link.hash) === activeId;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateProgress();
      updateActive();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateProgress();
  updateActive();

  /* ---------- 附录：从目录或快捷键直接打开 ---------- */
  var allDetails = Array.prototype.slice.call(document.querySelectorAll('.plan-appendix'));
  var toggleAll = document.querySelector('[data-plan-toggle-all]');

  function syncToggleAll() {
    if (!toggleAll || !allDetails.length) return;
    var allOpen = allDetails.every(function (d) { return d.open; });
    toggleAll.textContent = allOpen ? '收起全部附录' : '展开全部附录';
    toggleAll.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
  }

  function openAncestors(el) {
    if (!el) return;
    var details = el.tagName === 'DETAILS' ? el : el.closest('details');
    if (details && !details.open) details.open = true;
  }

  function revealTarget(target) {
    if (!target) return null;
    openAncestors(target);
    return target;
  }

  document.addEventListener('click', function (event) {
    var topButton = event.target.closest('[data-plan-top]');
    if (topButton) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }

    var openButton = event.target.closest('[data-plan-open]');
    if (openButton) {
      event.preventDefault();
      var label = openButton.getAttribute('data-plan-open');
      var detail = document.getElementById(label);
      if (!detail) return;
      revealTarget(detail);
      window.requestAnimationFrame(function () {
        detail.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      });
      try { history.replaceState(null, '', '#' + label); } catch (e) {}
      return;
    }

    var anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    var target = document.getElementById(idFromHash(anchor.hash));
    if (!target) return;
    revealTarget(target);
    var mobileToc = anchor.closest('.plan-mobile-toc');
    if (mobileToc) mobileToc.open = false;
  });

  if (toggleAll) {
    toggleAll.addEventListener('click', function () {
      var allOpen = allDetails.every(function (d) { return d.open; });
      allDetails.forEach(function (d) { d.open = !allOpen; });
      syncToggleAll();
      updateProgress();
      updateActive();
    });
    document.addEventListener('toggle', function (event) {
      if (event.target && event.target.classList && event.target.classList.contains('plan-appendix')) {
        syncToggleAll();
        updateProgress();
        updateActive();
      }
    }, true);
    syncToggleAll();
  }

  /* 带 #appendix-xx 的链接首次打开时，自动展开并定位到对应附录 */
  function revealFromHash() {
    var id = idFromHash(window.location.hash);
    if (!id) return;
    var target = document.getElementById(id);
    if (target) revealTarget(target);
  }
  window.addEventListener('hashchange', function () {
    revealFromHash();
    window.setTimeout(updateActive, 60);
  });
  revealFromHash();
  if (window.location.hash) {
    window.setTimeout(function () {
      var el = document.getElementById(idFromHash(window.location.hash));
      if (el) el.scrollIntoView({ block: 'start', behavior: 'auto' });
    }, 50);
  }

  /* ---------- 代码与模板：一键复制 ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-9999px';
      document.body.appendChild(area);
      area.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) resolve(); else reject(new Error('copy failed'));
      } catch (error) {
        document.body.removeChild(area);
        reject(error);
      }
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.plan-prose pre'), function (pre) {
    if (pre.parentElement && pre.parentElement.classList.contains('plan-codeblock')) return;
    var wrap = document.createElement('div');
    wrap.className = 'plan-codeblock';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'plan-copy';
    button.textContent = '复制';
    button.setAttribute('aria-label', '复制这段代码或模板');
    wrap.appendChild(button);

    var timer = null;
    button.addEventListener('click', function () {
      var code = pre.querySelector('code');
      var text = code ? code.innerText : pre.innerText;
      copyText(text).then(function () {
        button.textContent = '已复制';
        button.classList.add('is-copied');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          button.textContent = '复制';
          button.classList.remove('is-copied');
        }, 1800);
      }).catch(function () {
        button.textContent = '复制失败';
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { button.textContent = '复制'; }, 1800);
      });
    });
  });
})();
