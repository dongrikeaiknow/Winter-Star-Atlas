/* 拓展目录：搜索筛选、展开收起、匹配数量 */
(function () {
  'use strict';

  var root = document.querySelector('.outline-root');
  if (!root) return;

  var input = document.getElementById('outline-search');
  var matchEl = document.getElementById('outline-match');
  var empty = document.querySelector('.outline-empty');
  var expandAll = document.querySelector('[data-outline-expand]');
  var collapseAll = document.querySelector('[data-outline-collapse]');
  var records = [];
  var top = [];

  function readLabel(node) {
    var el = node.querySelector('.outline-branch__title, .outline-leaf__title');
    return el ? el.textContent.toLocaleLowerCase() : '';
  }

  function collect(node) {
    var branch = node.classList.contains('outline-branch');
    var details = branch ? node.querySelector(':scope > details') : null;
    var children = [];
    if (branch) {
      var list = details.querySelector(':scope > .outline-children');
      if (list) {
        for (var i = 0; i < list.children.length; i++) {
          children.push(collect(list.children[i]));
        }
      }
    }
    var rec = {
      node: node,
      details: details,
      isBranch: branch,
      children: children,
      label: readLabel(node),
      defaultOpen: !!(details && details.open),
      self: false,
      match: false
    };
    records.push(rec);
    return rec;
  }

  Array.prototype.forEach.call(root.children, function (child) { top.push(collect(child)); });
  var total = records.length;
  if (matchEl) matchEl.textContent = total.toLocaleString('en-US');

  function mark(rec, q) {
    var self = rec.label.indexOf(q) !== -1;
    var desc = false;
    for (var i = 0; i < rec.children.length; i++) {
      if (mark(rec.children[i], q)) desc = true;
    }
    rec.self = self;
    rec.match = self || desc;
    return rec.match;
  }

  function apply(rec, q, ancestorSelf) {
    if (!q) {
      rec.node.hidden = false;
      if (rec.details) rec.details.open = rec.defaultOpen;
      for (var j = 0; j < rec.children.length; j++) apply(rec.children[j], q, false);
      return;
    }
    var show = ancestorSelf || rec.self || rec.match;
    rec.node.hidden = !show;
    if (rec.details) {
      rec.details.open = show;
      var nextAncestor = ancestorSelf || rec.self;
      for (var k = 0; k < rec.children.length; k++) apply(rec.children[k], q, nextAncestor);
    }
  }

  function countVisible() {
    var count = 0;
    for (var i = 0; i < records.length; i++) if (!records[i].node.hidden) count++;
    return count;
  }

  var frame = 0;
  function update() {
    frame = 0;
    var q = input ? input.value.trim().toLocaleLowerCase() : '';
    if (!q) {
      top.forEach(function (rec) { apply(rec, '', false); });
      root.hidden = false;
      if (empty) empty.hidden = true;
      if (matchEl) matchEl.textContent = total.toLocaleString('en-US');
      return;
    }
    top.forEach(function (rec) { mark(rec, q); });
    top.forEach(function (rec) { apply(rec, q, false); });
    var visible = countVisible();
    if (matchEl) matchEl.textContent = visible.toLocaleString('en-US');
    if (empty) empty.hidden = visible !== 0;
    root.hidden = visible === 0;
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(update);
  }

  if (input) input.addEventListener('input', schedule);
  if (expandAll) {
    expandAll.addEventListener('click', function () {
      records.forEach(function (rec) { if (rec.details) rec.details.open = true; });
    });
  }
  if (collapseAll) {
    collapseAll.addEventListener('click', function () {
      records.forEach(function (rec) { if (rec.details) rec.details.open = false; });
    });
  }
})();
