/* ============================================================
   冬日星图 · 全站页面套件（页面档案 / 更新日志 / 反馈）
   四个入口共用：首页、星图、读书笔记、手记。
   页面信息从 #page-meta 读取；没有依赖、没有外部请求。
   ============================================================ */
(function () {
  'use strict';

  var FALLBACK_REPO = 'dongrikeaiknow/Winter-Star-Atlas';
  var TYPES = ['没看懂', '有错', '想加内容', '风格建议', '其他'];
  var state = { overlay: null, dialog: null, tab: 'log', prevFocus: null, launcher: null };

  function h(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function readMeta() {
    var raw = document.getElementById('page-meta') || document.getElementById('cpk-meta');
    var base = {
      title: document.title || '冬日星图',
      version: '',
      updated: '',
      summary: '',
      sections: [],
      changelog: [],
      file: {},
      page: {},
      feedback: {}
    };
    if (!raw) return base;
    try {
      var data = JSON.parse(raw.textContent || '{}');
      Object.keys(base).forEach(function (key) {
        if (data[key] == null) data[key] = base[key];
      });
      return data;
    } catch (err) {
      if (window.console && console.warn) console.warn('[page-kit] 无法读取页面档案', err);
      base.title = document.title || base.title;
      return base;
    }
  }

  var meta = readMeta();
  var feedback = meta.feedback || {};
  var repo = feedback.repo || (meta.file && meta.file.repo) || FALLBACK_REPO;
  var repoUrl = 'https://github.com/' + repo;

  function versionLabel(value) {
    if (!value) return '';
    return 'v' + String(value).replace(/^v/i, '');
  }

  function icon(name) {
    var svgNS = 'http://www.w3.org/2000/svg';
    var paths = {
      log: 'M5 4h14M5 12h14M5 20h8',
      feedback: 'M21 12a8 8 0 0 1-8 8H7l-4 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z',
      arrow: 'M5 12h14M13 6l6 6-6 6',
      copy: 'M9 9h11v11H9zM4 4h11v3M4 4v11h3',
      close: 'M6 6l12 12M18 6 6 18',
      dossier: 'M7 3.5h7l4 4V20H7zM14 3.5V8h4M9.5 12.5h6M9.5 16h4'
    };
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', paths[name] || paths.log);
    svg.appendChild(p);
    return svg;
  }

  function entryNode(entry) {
    var article = h('article', 'pk-log-entry');
    var head = h('div', 'pk-log-entry__head');
    if (entry.version) head.appendChild(h('span', 'pk-log-ver', versionLabel(entry.version)));
    if (entry.date) head.appendChild(h('time', 'pk-log-date', entry.date));
    article.appendChild(head);
    article.appendChild(h('h3', 'pk-log-title', entry.title || '更新记录'));
    var items = entry.items || [];
    if (items.length) {
      var ul = h('ul', 'pk-log-items');
      items.forEach(function (item) {
        ul.appendChild(h('li', null, typeof item === 'string' ? item : (item.text || '')));
      });
      article.appendChild(ul);
    }
    return article;
  }

  function fillLog(container, extraClass) {
    container.innerHTML = '';
    var list = h('div', 'pk-log-list' + (extraClass ? ' ' + extraClass : ''));
    var entries = meta.changelog || [];
    if (!entries.length) {
      list.appendChild(h('p', 'pk-feedback-intro', '这里还没有更新记录。'));
    } else {
      entries.forEach(function (entry) { list.appendChild(entryNode(entry)); });
    }
    container.appendChild(list);
  }

  function fillDossier(dl) {
    dl.innerHTML = '';
    var file = meta.file || {};
    var rows = [
      ['房间', meta.title || '冬日星图'],
      ['当前版本', versionLabel(meta.version) || '—'],
      ['最近更新', meta.updated || '—'],
      ['页面文件', file.path || file.name || '—'],
      ['反馈去向', repo]
    ];
    rows.forEach(function (row) {
      var wrap = h('div', 'pk-dossier__item');
      wrap.appendChild(h('dt', null, row[0]));
      wrap.appendChild(h('dd', null, row[1]));
      dl.appendChild(wrap);
    });
  }

  function shaRow(label, value, kind) {
    var row = h('div', 'pk-fp-row');
    var head = h('div', 'pk-fp-row__head');
    head.appendChild(h('span', 'pk-fp-label', label));
    var copy = h('button', 'pk-fp-copy', '复制');
    copy.type = 'button';
    copy.setAttribute('data-pk-copy-sha', kind);
    copy.setAttribute('aria-label', '复制' + label);
    if (!value) copy.disabled = true;
    head.appendChild(copy);
    row.appendChild(head);
    var code = h('code', 'pk-fp-hash' + (value ? '' : ' is-empty'), value || '尚未写入指纹');
    row.appendChild(code);
    return row;
  }

  function buildFingerprint() {
    var file = meta.file || {};
    var page = meta.page || {};
    var wrap = h('section', 'pk-fp');
    wrap.setAttribute('aria-label', '文件指纹');
    var head = h('div', 'pk-fp__head');
    var heading = h('div', 'pk-fp__heading');
    heading.appendChild(h('p', 'pk-fp__kicker', 'FILE FINGERPRINT / 文件指纹'));
    heading.appendChild(h('h3', 'pk-fp__title', '两枚 SHA-256'));
    head.appendChild(heading);
    var copyAll = h('button', 'pk-fp-copy pk-fp-copy--cite');
    copyAll.type = 'button';
    copyAll.setAttribute('data-pk-copy-cite', '');
    copyAll.appendChild(icon('copy'));
    copyAll.appendChild(document.createTextNode('复制引用'));
    head.appendChild(copyAll);
    wrap.appendChild(head);
    var grid = h('div', 'pk-fp__grid');
    grid.appendChild(shaRow('文件 SHA-256', file.sha256 || '', 'file'));
    grid.appendChild(shaRow('页面内容 SHA-256', page.sha256 || '', 'page'));
    wrap.appendChild(grid);
    wrap.appendChild(h('p', 'pk-fp__note', '文件指纹按去掉页面档案元数据块后的整页 HTML 计算；页面内容指纹再去掉全部脚本、样式与注释，只认正文。只改版本号、日志或这两枚指纹，不会改变它们自己。'));
    var status = h('p', 'pk-fp-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    wrap.appendChild(status);
    return wrap;
  }

  function citationText() {
    var file = meta.file || {};
    var page = meta.page || {};
    return [
      '冬日星图 · 页面引用',
      '页面：' + (meta.title || '冬日星图'),
      '版本：' + (versionLabel(meta.version) || '未标版本'),
      '文件：' + (file.path || file.name || '未知'),
      '页面 ID：' + (meta.pageId || '未知'),
      '文件 SHA-256：' + (file.sha256 || '未记录'),
      '页面内容 SHA-256：' + (page.sha256 || '未记录')
    ].join('\n');
  }

  function setTab(name) {
    if (!state.overlay) return;
    var tab = name === 'feedback' ? 'feedback' : 'log';
    state.tab = tab;
    var tabs = state.overlay.querySelectorAll('[data-pk-tab]');
    Array.prototype.forEach.call(tabs, function (btn) {
      btn.setAttribute('aria-selected', btn.getAttribute('data-pk-tab') === tab ? 'true' : 'false');
      btn.tabIndex = btn.getAttribute('data-pk-tab') === tab ? 0 : -1;
    });
    var panels = state.overlay.querySelectorAll('.pk-panel');
    Array.prototype.forEach.call(panels, function (panel) {
      panel.hidden = panel.getAttribute('data-pk-panel') !== tab;
    });
    var body = state.overlay.querySelector('.pk-dialog__body');
    if (body) body.scrollTop = 0;
  }

  function buildDialog() {
    var overlay = h('div', 'pk-overlay');
    overlay.hidden = true;

    var dialog = h('section', 'pk-dialog');
    dialog.id = 'pk-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'pk-dialog-title');
    dialog.setAttribute('aria-describedby', 'pk-dialog-summary');
    dialog.tabIndex = -1;

    var top = h('div', 'pk-dialog__top');
    var heading = h('div', 'pk-dialog__heading');
    heading.appendChild(h('p', 'pk-dialog__kicker', 'WINTER STAR ATLAS / PAGE KIT'));
    var title = h('h2', 'pk-dialog__title', '页面档案');
    title.id = 'pk-dialog-title';
    heading.appendChild(title);
    var summary = h('p', 'pk-dialog__summary', meta.summary || '这一页的更新日志与反馈入口。');
    summary.id = 'pk-dialog-summary';
    heading.appendChild(summary);
    top.appendChild(heading);

    var close = h('button', 'pk-close');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭页面档案');
    close.appendChild(icon('close'));
    top.appendChild(close);
    dialog.appendChild(top);

    var tabs = h('div', 'pk-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '页面档案选项');
    var logTab = h('button', 'pk-tab');
    logTab.type = 'button';
    logTab.id = 'pk-tab-log';
    logTab.setAttribute('role', 'tab');
    logTab.setAttribute('aria-controls', 'pk-panel-log');
    logTab.setAttribute('data-pk-tab', 'log');
    logTab.appendChild(icon('log'));
    logTab.appendChild(document.createTextNode('更新日志'));
    tabs.appendChild(logTab);
    var feedbackTab = h('button', 'pk-tab');
    feedbackTab.type = 'button';
    feedbackTab.id = 'pk-tab-feedback';
    feedbackTab.setAttribute('role', 'tab');
    feedbackTab.setAttribute('aria-controls', 'pk-panel-feedback');
    feedbackTab.setAttribute('data-pk-tab', 'feedback');
    feedbackTab.appendChild(icon('feedback'));
    feedbackTab.appendChild(document.createTextNode('反馈'));
    tabs.appendChild(feedbackTab);
    dialog.appendChild(tabs);

    var body = h('div', 'pk-dialog__body');

    var panelLog = h('div', 'pk-panel');
    panelLog.id = 'pk-panel-log';
    panelLog.setAttribute('role', 'tabpanel');
    panelLog.setAttribute('aria-labelledby', 'pk-tab-log');
    panelLog.setAttribute('data-pk-panel', 'log');
    var dossier = h('dl', 'pk-dossier');
    dossier.id = 'pk-dossier';
    panelLog.appendChild(dossier);
    panelLog.appendChild(buildFingerprint());
    var logHost = h('div', 'pk-log-host');
    panelLog.appendChild(logHost);
    var foot = h('p', 'pk-dialog__foot');
    foot.appendChild(document.createTextNode('四个入口共用同一套页面套件。历史笔记与内容数据保持原样；'));
    var issuesLink = h('a', null, '去 GitHub 看已有反馈');
    issuesLink.href = repoUrl + '/issues';
    issuesLink.target = '_blank';
    issuesLink.rel = 'noopener noreferrer';
    foot.appendChild(issuesLink);
    foot.appendChild(document.createTextNode('。'));
    panelLog.appendChild(foot);
    body.appendChild(panelLog);

    var panelFeedback = h('div', 'pk-panel');
    panelFeedback.id = 'pk-panel-feedback';
    panelFeedback.setAttribute('role', 'tabpanel');
    panelFeedback.setAttribute('aria-labelledby', 'pk-tab-feedback');
    panelFeedback.setAttribute('data-pk-panel', 'feedback');
    panelFeedback.appendChild(buildFeedbackForm());
    body.appendChild(panelFeedback);

    dialog.appendChild(body);
    overlay.appendChild(dialog);

    overlay.addEventListener('mousedown', function (event) {
      if (event.target === overlay) closeDialog();
    });

    state.overlay = overlay;
    state.dialog = dialog;
    document.body.appendChild(overlay);
    fillDossier(dossier);
    fillLog(logHost, 'pk-log-list--dialog');
    setTab(state.tab);
    return overlay;
  }

  function buildFeedbackForm() {
    var wrap = h('div', 'pk-feedback-wrap');
    wrap.appendChild(h('p', 'pk-feedback-intro', '看到哪里不清楚、哪里出错了，或者只是想提一句建议，都可以写在这里。内容会先整理成一份 Issue 草稿，由你在 GitHub 确认后提交。'));

    var form = document.createElement('form');
    form.id = 'pk-feedback-form';
    form.noValidate = true;

    var typeField = document.createElement('fieldset');
    typeField.className = 'pk-field';
    var legend = document.createElement('legend');
    legend.appendChild(document.createTextNode('这是什么反馈？'));
    typeField.appendChild(legend);
    var typeRow = h('div', 'pk-types');
    TYPES.forEach(function (name, index) {
      var label = h('label', 'pk-type');
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'pk-type';
      input.value = name;
      if (name === '风格建议') input.checked = true;
      label.appendChild(input);
      label.appendChild(h('span', null, name));
      typeRow.appendChild(label);
    });
    typeField.appendChild(typeRow);
    form.appendChild(typeField);

    var sectionField = h('div', 'pk-field');
    var sectionLabel = h('label', 'pk-field__label', '页面区域');
    sectionLabel.setAttribute('for', 'pk-feedback-section');
    sectionField.appendChild(sectionLabel);
    var select = document.createElement('select');
    select.id = 'pk-feedback-section';
    select.className = 'pk-select';
    var all = document.createElement('option');
    all.value = '整页';
    all.textContent = '整页 / 不确定';
    select.appendChild(all);
    (meta.sections || []).forEach(function (item) {
      if (!item || !item.name) return;
      var opt = document.createElement('option');
      opt.value = item.name;
      opt.textContent = item.name;
      select.appendChild(opt);
    });
    sectionField.appendChild(select);
    form.appendChild(sectionField);

    var textField = h('div', 'pk-field');
    var textLabel = h('label', 'pk-field__label');
    textLabel.setAttribute('for', 'pk-feedback-text');
    textLabel.appendChild(document.createTextNode('想说的话 '));
    textLabel.appendChild(h('span', 'pk-sub', '（必填）'));
    textField.appendChild(textLabel);
    var textarea = document.createElement('textarea');
    textarea.id = 'pk-feedback-text';
    textarea.className = 'pk-textarea';
    textarea.rows = 5;
    textarea.placeholder = '比如：这里读起来有点绕；这一块的风格可以再……';
    textField.appendChild(textarea);
    form.appendChild(textField);

    var actions = h('div', 'pk-feedback-actions');
    var submit = h('button', 'pk-btn pk-btn--primary');
    submit.type = 'submit';
    submit.appendChild(document.createTextNode('生成并去 GitHub 提交'));
    submit.appendChild(icon('arrow'));
    actions.appendChild(submit);
    var copy = h('button', 'pk-btn');
    copy.type = 'button';
    copy.id = 'pk-feedback-copy';
    copy.appendChild(icon('copy'));
    copy.appendChild(document.createTextNode('复制反馈内容'));
    actions.appendChild(copy);
    var existing = h('a', 'pk-btn', '已有反馈');
    existing.href = repoUrl + '/issues';
    existing.target = '_blank';
    existing.rel = 'noopener noreferrer';
    actions.appendChild(existing);
    form.appendChild(actions);

    var status = h('p', 'pk-feedback-status');
    status.id = 'pk-feedback-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    form.appendChild(status);

    var info = h('p', 'pk-feedback-meta', '反馈会带上：' + (meta.title || '冬日星图') + ' · ' + (versionLabel(meta.version) || '未标版本') + ' · ' + ((meta.file && meta.file.path) || '页面'));
    form.appendChild(info);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var draft = composeDraft(form);
      if (!draft) return;
      var url = repoUrl + '/issues/new?title=' + encodeURIComponent(draft.title) + '&body=' + encodeURIComponent(draft.body);
      var copied = false;
      if (url.length > 7600) {
        copied = fallbackCopy(draft.body);
        var shortBody = '反馈正文较长，已复制到剪贴板，请在这里粘贴后提交。\n\n' + draft.info;
        url = repoUrl + '/issues/new?title=' + encodeURIComponent(draft.title) + '&body=' + encodeURIComponent(shortBody);
      }
      var opened = window.open(url, '_blank');
      if (opened) {
        try { opened.opener = null; } catch (e) {}
        setStatus(copied ? '正文较长，已复制到剪贴板；请在 GitHub 的正文框中粘贴后提交。' : '已打开 GitHub 新建 Issue 页面；确认内容后提交即可。', 'ok', status);
      } else {
        setStatus('浏览器可能拦截了新窗口。请点「复制反馈内容」，再打开 GitHub Issues 新建反馈。', 'warn', status);
      }
    });
    copy.addEventListener('click', function () {
      var draft = composeDraft(form);
      if (!draft) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(draft.body).then(function () {
          setStatus('反馈内容已复制，可以粘贴到 GitHub Issue。', 'ok', status);
        }, function () {
          var ok = fallbackCopy(draft.body);
          setStatus(ok ? '反馈内容已复制，可以粘贴到 GitHub Issue。' : '没能自动复制，请手动选中文字复制。', ok ? 'ok' : 'warn', status);
        });
      } else {
        var ok = fallbackCopy(draft.body);
        setStatus(ok ? '反馈内容已复制，可以粘贴到 GitHub Issue。' : '没能自动复制，请手动选中文字复制。', ok ? 'ok' : 'warn', status);
      }
    });

    return wrap.appendChild(form), wrap;
  }

  function setStatus(message, kind, node) {
    var target = node || (state.dialog && state.dialog.querySelector('#pk-feedback-status'));
    if (!target) return;
    target.textContent = message;
    target.className = 'pk-feedback-status' + (kind ? ' is-' + kind : '');
  }

  function setFingerprintStatus(message, kind) {
    var target = state.dialog && state.dialog.querySelector('.pk-fp-status');
    if (!target) return;
    target.textContent = message;
    target.className = 'pk-fp-status' + (kind ? ' is-' + kind : '');
  }

  function copyToClipboard(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        done(true);
      }, function () {
        done(fallbackCopy(text));
      });
    } else {
      done(fallbackCopy(text));
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.left = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  function composeDraft(form) {
    var checked = form.querySelector('input[name="pk-type"]:checked');
    var type = checked ? checked.value : '其他';
    var sectionSelect = form.querySelector('#pk-feedback-section');
    var section = sectionSelect ? sectionSelect.value : '整页';
    var textarea = form.querySelector('#pk-feedback-text');
    var status = form.querySelector('#pk-feedback-status');
    var text = (textarea.value || '').trim();
    if (!text) {
      setStatus('先写一点内容，再生成反馈。', 'warn', status);
      textarea.focus();
      return null;
    }
    var file = meta.file || {};
    var page = meta.page || {};
    var title = '[反馈] ' + (meta.title || '冬日星图') + ' · ' + section + ' · ' + type;
    var info = [
      '- 页面：' + (meta.title || '冬日星图'),
      '- 页面区域：' + section,
      '- 页面版本：' + (versionLabel(meta.version) || '未标版本'),
      '- 文件：' + (file.path || file.name || '未知'),
      '- 页面 ID：' + (meta.pageId || '未知'),
      '- 文件 SHA-256：' + (file.sha256 || '未记录'),
      '- 页面内容 SHA-256：' + (page.sha256 || '未记录'),
      '- 地址：' + window.location.href.split('#')[0]
    ].join('\n');
    var body = [
      '**反馈类型**：' + type,
      '**页面区域**：' + section,
      '',
      '**想说的话**',
      text,
      '',
      '---',
      '**页面信息（自动附带）**',
      info
    ].join('\n');
    return { title: title, body: body, info: info };
  }

  function openDialog(tab) {
    if (!state.overlay) buildDialog();
    state.prevFocus = document.activeElement;
    state.overlay.hidden = false;
    document.body.classList.add('pk-modal-open');
    if (state.launcher) state.launcher.setAttribute('aria-expanded', 'true');
    setTab(tab || 'log');
    window.setTimeout(function () {
      if (state.dialog) {
        try { state.dialog.focus({ preventScroll: true }); } catch (e) { state.dialog.focus(); }
      }
    }, 20);
  }

  function closeDialog() {
    if (!state.overlay || state.overlay.hidden) return;
    state.overlay.hidden = true;
    document.body.classList.remove('pk-modal-open');
    if (state.launcher) state.launcher.setAttribute('aria-expanded', 'false');
    if (state.prevFocus && state.prevFocus.focus) {
      try { state.prevFocus.focus({ preventScroll: true }); } catch (e) { state.prevFocus.focus(); }
    }
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    var opener = target.closest && target.closest('[data-pk-open]');
    if (opener) {
      event.preventDefault();
      openDialog(opener.getAttribute('data-pk-open'));
      return;
    }
    if (!state.overlay || state.overlay.hidden) return;
    if (target.closest && target.closest('.pk-close')) {
      event.preventDefault();
      closeDialog();
      return;
    }
    var tabBtn = target.closest && target.closest('[data-pk-tab]');
    if (tabBtn) {
      setTab(tabBtn.getAttribute('data-pk-tab'));
      return;
    }
    var copySha = target.closest && target.closest('[data-pk-copy-sha]');
    if (copySha) {
      event.preventDefault();
      var kind = copySha.getAttribute('data-pk-copy-sha');
      var file = meta.file || {};
      var page = meta.page || {};
      var text = kind === 'file' ? file.sha256 : page.sha256;
      if (!text) {
        setFingerprintStatus('这一页尚未写入对应的 SHA-256。', 'warn');
        return;
      }
      copyToClipboard(text, function (ok) {
        setFingerprintStatus(ok ? (kind === 'file' ? '文件 SHA-256 已复制。' : '页面内容 SHA-256 已复制。') : '没能自动复制，请手动选中哈希文字复制。', ok ? 'ok' : 'warn');
      });
      return;
    }
    var copyCite = target.closest && target.closest('[data-pk-copy-cite]');
    if (copyCite) {
      event.preventDefault();
      copyToClipboard(citationText(), function (ok) {
        setFingerprintStatus(ok ? '引用信息已复制（含标题、版本与两枚 SHA-256）。' : '没能自动复制，请手动选中文字复制。', ok ? 'ok' : 'warn');
      });
    }
  });

  document.addEventListener('keydown', function (event) {
    if (!state.overlay || state.overlay.hidden) return;
    if (event.key === 'Escape' || event.key === 'Esc') {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (event.key === 'Tab' && state.dialog) {
      var focusable = state.dialog.querySelectorAll('a[href], button:not([disabled]), textarea, select, input:not([disabled])');
      var list = Array.prototype.filter.call(focusable, function (node) {
        return node.getClientRects().length > 0 || node.type === 'radio';
      });
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === state.dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  function mountLauncher() {
    if (state.launcher) return;
    var btn = h('button', 'pk-launch');
    btn.type = 'button';
    btn.setAttribute('data-pk-open', 'log');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-controls', 'pk-dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = '页面档案：改版日志与页面信息';
    btn.appendChild(icon('dossier'));
    btn.appendChild(h('span', null, '页面档案'));
    document.body.appendChild(btn);
    state.launcher = btn;
  }

  function init() {
    mountLauncher();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();

  window.PageKit = {
    meta: meta,
    open: openDialog,
    close: closeDialog,
    composer: composeDraft
  };
})();
