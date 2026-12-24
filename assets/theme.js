/* 冬日星图 · 主题预设：首屏前确定明暗，避免闪白。沿用星图页面的 nbu-theme。 */
(function () {
  var theme;
  try {
    theme = localStorage.getItem('nbu-theme');
  } catch (err) {
    theme = null;
  }
  if (!theme) {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();
