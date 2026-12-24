/* 文章原文页：目录定位与当前章节高亮 */
(function () {
  'use strict';

  var links = Array.prototype.slice.call(document.querySelectorAll('.article-toc .toc-list a'));
  if (!links.length) return;

  var entries = links.map(function (link) {
    var id = link.getAttribute('href').slice(1);
    return { link: link, heading: document.getElementById(id) };
  }).filter(function (entry) { return entry.heading; });

  if (!entries.length) return;

  var ticking = false;
  function setActive(activeId) {
    entries.forEach(function (entry) {
      var on = entry.heading.id === activeId;
      entry.link.classList.toggle('is-active', on);
      if (on) entry.link.setAttribute('aria-current', 'location');
      else entry.link.removeAttribute('aria-current');
    });
  }

  function update() {
    ticking = false;
    var active = entries[0].heading;
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].heading.getBoundingClientRect().top <= 140) active = entries[i].heading;
      else break;
    }
    if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 6) {
      active = entries[entries.length - 1].heading;
    }
    setActive(active.id);
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  update();

  /* 手机端目录：点击章节后自动收起，避免遮挡正文 */
  var mobileToc = document.querySelector('.mobile-toc');
  if (mobileToc) {
    mobileToc.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (link) mobileToc.open = false;
    });
  }
})();
