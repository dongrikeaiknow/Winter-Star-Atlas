/* ============================================================
   factfulness-visual.js — 《事实》可视化助读页交互（V2.0）
   全部原生 JS + Canvas 2D，无外部依赖。
   包含：十章互动图 + 三维十本能星图 + 单题式直觉体检。
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var redrawers = [];
  var palette = {};
  var FONT_BODY = 'sans-serif';
  var FONT_SERIF = 'serif';

  var PALETTE_KEYS = [
    'blue', 'blue-soft', 'pink', 'pink-soft', 'amber', 'amber-soft',
    'teal', 'teal-soft', 'ink', 'ink-soft', 'card', 'card-soft',
    'paper', 'paper-deep', 'hair', 'hair-strong'
  ];

  function readPalette() {
    var cs = getComputedStyle(root);
    PALETTE_KEYS.forEach(function (name) {
      palette[name] = cs.getPropertyValue('--' + name).trim();
    });
    FONT_BODY = getComputedStyle(document.body).fontFamily || 'sans-serif';
    FONT_SERIF = cs.getPropertyValue('--font-display').trim() || 'serif';
  }

  /* ---------- 小工具 ---------- */
  function slice(list) { return Array.prototype.slice.call(list); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function smoothRange(v, a, b) { return smooth01((v - a) / (b - a)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function seeded(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function hexToRgb(hex) {
    var h = String(hex || '').trim();
    if (h.charAt(0) === '#') h = h.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [120, 120, 120];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')';
  }
  function mixHex(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return 'rgb(' + Math.round(lerp(ca[0], cb[0], t)) + ',' + Math.round(lerp(ca[1], cb[1], t)) + ',' + Math.round(lerp(ca[2], cb[2], t)) + ')';
  }
  function font(size, weight, serif) {
    return (weight || 500) + ' ' + size + 'px ' + (serif ? FONT_SERIF : FONT_BODY);
  }
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function whenVisible(el, cb, threshold) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { cb(en.isIntersecting); });
    }, { threshold: threshold == null ? 0.05 : threshold });
    io.observe(el);
  }

  /* ---------- 画布舞台：DPR 自适应 + 尺寸/主题变化时重绘 ---------- */
  function createStage(canvas, draw) {
    var ctx = canvas.getContext('2d');
    var info = { w: 0, h: 0, dpr: 0 };
    function redraw() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      var w = Math.round(rect.width), h = Math.round(rect.height);
      info.w = w; info.h = h; info.dpr = dpr;
      var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
    }
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { redraw(); });
      ro.observe(canvas);
    }
    window.addEventListener('resize', redraw);
    redrawers.push(redraw);
    redraw();
    return { info: info, ctx: ctx, redraw: redraw };
  }

  /* ---------- 通用折线 / 曲线采样 ---------- */
  function polyline(pts) {
    var lens = [0], total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(total);
    }
    return { pts: pts, lens: lens, total: total || 1 };
  }
  function cubicPath(p0, c1, c2, p3, steps) {
    var n = steps || 28, pts = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, m = 1 - t;
      pts.push([
        m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p3[0],
        m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p3[1]
      ]);
    }
    return polyline(pts);
  }
  function linePath(a, b) { return polyline([a, b]); }
  function pointAt(path, t) {
    var d = clamp(t, 0, 1) * path.total;
    var lo = 0, hi = path.lens.length - 1;
    while (lo < hi - 1) {
      var mid = (lo + hi) >> 1;
      if (path.lens[mid] <= d) lo = mid; else hi = mid;
    }
    var a = path.pts[lo], b = path.pts[hi];
    var seg = path.lens[hi] - path.lens[lo] || 1;
    var f = (d - path.lens[lo]) / seg;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  function arrowHead(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size, size * 0.55);
    ctx.lineTo(-size, -size * 0.55);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

function initGap() {
    var canvas = document.getElementById('fv-gap-canvas');
    var range = document.getElementById('fv-gap-range');
    var note = document.getElementById('fv-gap-note');
    if (!canvas || !range) return;
    var btns = slice(document.querySelectorAll('[data-gap]'));

    var LEVELS = [
      { name: '极端贫困', pop: 10, color: 'amber' },
      { name: '第二级', pop: 30, color: 'pink' },
      { name: '第三级', pop: 20, color: 'teal' },
      { name: '高收入', pop: 10, color: 'blue' }
    ];
    var DOTS = [];
    var i;
    for (i = 0; i < 10; i++) DOTS.push({ side: 0, bIdx: i, level: 3, fIdx: i });
    var levelCount = [10, 30, 20];
    for (var lv = 0; lv < 3; lv++) {
      for (var j = 0; j < levelCount[lv]; j++) DOTS.push({ side: 1, level: lv, fIdx: j });
    }
    var rightIdx = 0;
    DOTS.forEach(function (d) {
      if (d.side === 1) d.bIdx = rightIdx++;
    });

    var t = 0;
    var anim = null;
    var interacted = false;
    var lastFour = null;
    var autoPlayed = false;
    var stage;

    function gridBox(x0, x1, cols, rows, y0, y1) {
      var pts = [];
      var cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
      for (var k = 0; k < cols * rows; k++) {
        var c = k % cols, r = Math.floor(k / cols);
        pts.push([x0 + cw * (c + 0.5), y0 + ch * (r + 0.5)]);
      }
      return pts;
    }

    function paintGap(ctx, w, h) {
      if (!w || !h) return;
      var u = smooth01(t);
      var narrow = w < 480;
      var padX = narrow ? 14 : 30;
      var plotTop = narrow ? 44 : 48;
      var plotBottom = h - (narrow ? 54 : 56);
      var usable = w - padX * 2;
      var inkSoft = palette['ink-soft'];
      var ink = palette.ink;
      var r = clamp(w / 88, 2.4, 5.2);

      // 二分镜布局
      var gap = usable * (narrow ? 0.2 : 0.21);
      var leftW = (usable - gap) * 10 / 70;
      var rightW = (usable - gap) * 60 / 70;
      var bLeft = gridBox(padX, padX + leftW, 2, 5, plotTop + 4, plotBottom - 4);
      var bRight = gridBox(padX + leftW + gap, padX + leftW + gap + rightW, 10, 6, plotTop + 4, plotBottom - 4);

      // 四级布局
      var g4 = narrow ? 6 : 12;
      var usable4 = usable - g4 * 3;
      var xs = [], cur = padX;
      for (var li = 0; li < 4; li++) {
        var wd = usable4 * LEVELS[li].pop / 70;
        xs.push([cur, cur + wd]);
        cur += wd + g4;
      }
      var cols = [2, 5, 5, 2], rows = [5, 6, 4, 5];
      var fourPts = [];
      for (var li3 = 0; li3 < 4; li3++) {
        fourPts.push(gridBox(xs[li3][0], xs[li3][1], cols[li3], rows[li3], plotTop + 4, plotBottom - 4));
      }

      // 点
      for (var k = 0; k < DOTS.length; k++) {
        var d = DOTS[k];
        var from = d.side === 0 ? bLeft[d.bIdx] : bRight[d.bIdx];
        var to = fourPts[d.level][d.fIdx];
        var x = lerp(from[0], to[0], u);
        var y = lerp(from[1], to[1], u);
        var fromColor = d.side === 0 ? palette.blue : palette.pink;
        var toColor = palette[LEVELS[d.level].color];
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = mixHex(fromColor, toColor, u);
        ctx.fill();
      }

      // 二分镜的鸿沟与标签
      var alphaB = 1 - smoothRange(u, 0.06, 0.42);
      if (alphaB > 0.01) {
        var gapX = padX + leftW + gap / 2;
        ctx.save();
        ctx.globalAlpha = alphaB;
        ctx.strokeStyle = rgba(inkSoft, 0.55);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(gapX, plotTop + 8);
        ctx.lineTo(gapX, plotBottom - 8);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = inkSoft;
        ctx.font = font(narrow ? 10.5 : 11.5, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('想象中的鸿沟', gapX, 24);
        var lc = (padX + padX + leftW) / 2;
        var rc = (padX + leftW + gap + w - padX) / 2;
        ctx.font = font(narrow ? 10 : 11.5);
        ctx.fillStyle = inkSoft;
        ctx.fillText('高收入', lc, plotBottom + 18);
        ctx.fillText('其余世界', rc, plotBottom + 18);
        ctx.font = font(narrow ? 12.5 : 14.5, 700, true);
        ctx.fillStyle = palette.blue;
        ctx.fillText('10 亿', lc, plotBottom + 34);
        ctx.fillStyle = palette.pink;
        ctx.fillText('60 亿', rc, plotBottom + 34);
        ctx.restore();
      }

      // 四级真相：括号与标签
      var alphaF = smoothRange(u, 0.52, 0.88);
      if (alphaF > 0.01) {
        ctx.save();
        ctx.globalAlpha = alphaF;
        var bx1 = xs[1][0] + 2, bx2 = xs[2][1] - 2, by = 27;
        ctx.strokeStyle = rgba(ink, 0.55);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx1, by + 5);
        ctx.lineTo(bx1, by);
        ctx.lineTo(bx2, by);
        ctx.lineTo(bx2, by + 5);
        ctx.stroke();
        ctx.fillStyle = ink;
        ctx.font = font(narrow ? 10.5 : 11.5, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('中间两级 50 亿人 · 鸿沟不存在', (bx1 + bx2) / 2, 19);
        for (var li2 = 0; li2 < 4; li2++) {
          var cx = (xs[li2][0] + xs[li2][1]) / 2;
          ctx.font = font(narrow ? 10 : 11.5);
          ctx.fillStyle = inkSoft;
          ctx.fillText(LEVELS[li2].name, cx, plotBottom + 18);
          ctx.font = font(narrow ? 12.5 : 14.5, 700, true);
          ctx.fillStyle = palette[LEVELS[li2].color];
          ctx.fillText(LEVELS[li2].pop + ' 亿', cx, plotBottom + 34);
        }
        ctx.restore();
      }
    }

    function syncDOM(force) {
      var pct = Math.round(t * 100);
      if (range.value !== String(pct)) range.value = String(pct);
      var isFour = t >= 0.5;
      if (force !== true && isFour === lastFour) return;
      lastFour = isFour;
      btns.forEach(function (b) {
        var on = (b.dataset.gap === '100') === isFour;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      note.innerHTML = isFour
        ? '四级摊开后，中间两级几乎连在一起——<b>鸿沟并不存在</b>，绝大多数人生活在中间。每一点约 1 亿人。'
        : '两颗点阵，中间隔着一道想象中的鸿沟（每一点约 1 亿人）。把滑块往右拉。';
    }

    stage = createStage(canvas, paintGap);

    function stopAnim() {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
    }
    function animateTo(to, dur) {
      stopAnim();
      if (reduceMotion || dur <= 0) {
        t = to; stage.redraw(); syncDOM(true); return;
      }
      var from = t, start = performance.now();
      function step(now) {
        var k = Math.min(1, (now - start) / dur);
        t = lerp(from, to, easeInOutCubic(k));
        stage.redraw();
        syncDOM();
        if (k < 1) anim = requestAnimationFrame(step);
        else { anim = null; syncDOM(true); }
      }
      anim = requestAnimationFrame(step);
    }

    range.addEventListener('input', function () {
      interacted = true;
      stopAnim();
      t = clamp(Number(range.value) / 100, 0, 1);
      stage.redraw();
      syncDOM(true);
    });
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        interacted = true;
        animateTo(Number(btn.dataset.gap) / 100, 850);
      });
    });

    syncDOM(true);
    whenVisible(canvas, function (vis) {
      if (!vis || autoPlayed) return;
      autoPlayed = true;
      if (reduceMotion) return;
      window.setTimeout(function () {
        if (!interacted) animateTo(1, 1900);
      }, 600);
    }, 0.35);
  }

  /* ============================================================
     02 负面思维：新闻镜头远近对照
     ============================================================ */
  function initLens() {
    var canvas = document.getElementById('fv-lens-canvas');
    var range = document.getElementById('fv-lens-range');
    var stateEl = document.getElementById('fv-lens-state');
    var headline = document.getElementById('fv-lens-headline');
    var note = document.getElementById('fv-lens-note');
    if (!canvas || !range) return;
    var POINTS = [
      [1800, 88], [1820, 84], [1850, 76], [1880, 66], [1900, 58], [1920, 52],
      [1940, 46], [1960, 40], [1968, 34], [1972, 39], [1978, 33], [1990, 28],
      [2000, 22], [2005, 18], [2009, 23], [2013, 15], [2018, 10], [2020, 9]
    ];
    var L = 100;

    function valueAt(year) {
      var pts = POINTS;
      if (year <= pts[0][0]) return pts[0][1];
      if (year >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
      var i = 0;
      while (i < pts.length - 2 && year > pts[i + 1][0]) i++;
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      var t = (year - p1[0]) / (p2[0] - p1[0]);
      var t2 = t * t, t3 = t2 * t;
      return 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
    }
    function niceStep(span, target) {
      var cands = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
      for (var i = 0; i < cands.length; i++) {
        if (span / cands[i] <= target) return cands[i];
      }
      return cands[cands.length - 1];
    }

    function paintLens(ctx, w, h) {
      if (!w || !h) return;
      var u = smooth01(L / 100);
      var X0 = lerp(2003, 1795, u), X1 = lerp(2011, 2025, u);
      var Y0 = lerp(14, 0, u), Y1 = lerp(27, 100, u);
      var narrow = w < 480;
      var padL = narrow ? 40 : 48, padR = narrow ? 12 : 20;
      var padT = 18, padB = narrow ? 30 : 34;
      var plotL = padL, plotR = w - padR, plotT = padT, plotB = h - padB;
      var inkSoft = palette['ink-soft'];
      var teal = palette.teal, pink = palette.pink;

      function sx(year) { return plotL + (year - X0) / (X1 - X0) * (plotR - plotL); }
      function sy(val) { return plotB - (val - Y0) / (Y1 - Y0) * (plotB - plotT); }

      // 网格与刻度
      var yStep = niceStep(Y1 - Y0, 5);
      var xStep = niceStep(X1 - X0, 5);
      ctx.lineWidth = 1;
      ctx.font = font(narrow ? 9.5 : 10.5);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      var yStart = Math.ceil((Y0 + 1e-6) / yStep) * yStep;
      for (var yv = yStart; yv <= Y1 + 1e-6; yv += yStep) {
        var yy = sy(yv);
        ctx.strokeStyle = palette.hair;
        ctx.beginPath();
        ctx.moveTo(plotL, yy);
        ctx.lineTo(plotR, yy);
        ctx.stroke();
        ctx.fillStyle = inkSoft;
        ctx.fillText(Math.round(yv) + '%', plotL - 7, yy);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      var xStart = Math.ceil((X0 + 1e-6) / xStep) * xStep;
      for (var xv = xStart; xv <= X1 + 1e-6; xv += xStep) {
        ctx.fillStyle = inkSoft;
        ctx.fillText(String(Math.round(xv)), sx(xv), plotB + (narrow ? 15 : 17));
      }
      ctx.strokeStyle = palette['hair-strong'];
      ctx.beginPath();
      ctx.moveTo(plotL, plotB);
      ctx.lineTo(plotR, plotB);
      ctx.stroke();

      // 裁剪后的主曲线
      var fromYear = Math.max(X0, 1800), toYear = Math.min(X1, 2020);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotL, plotT, plotR - plotL, plotB - plotT);
      ctx.clip();

      if (toYear > fromYear) {
        var N = 160, pts = [];
        for (var i = 0; i <= N; i++) {
          var yr = fromYear + (toYear - fromYear) * i / N;
          pts.push([sx(yr), sy(valueAt(yr))]);
        }
        // 面积
        var grad = ctx.createLinearGradient(0, plotT, 0, plotB);
        grad.addColorStop(0, rgba(teal, 0.22));
        grad.addColorStop(1, rgba(teal, 0.015));
        ctx.beginPath();
        ctx.moveTo(pts[0][0], plotB);
        for (var j = 0; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.lineTo(pts[pts.length - 1][0], plotB);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        // 线
        ctx.beginPath();
        for (var k = 0; k < pts.length; k++) {
          if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]); else ctx.lineTo(pts[k][0], pts[k][1]);
        }
        ctx.strokeStyle = teal;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 特写镜头里的回升带
      var zoomA = 1 - smoothRange(u, 0.18, 0.5);
      if (zoomA > 0.01) {
        var zx1 = sx(2005), zx2 = sx(2009);
        ctx.fillStyle = rgba(pink, 0.08 * zoomA);
        ctx.fillRect(zx1, plotT, zx2 - zx1, plotB - plotT);
        ctx.strokeStyle = rgba(pink, 0.6 * zoomA);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        [zx1, zx2].forEach(function (zx) {
          ctx.beginPath();
          ctx.moveTo(zx, plotT + 6);
          ctx.lineTo(zx, plotB);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        // 端点
        [[2005, 18], [2009, 23]].forEach(function (pp) {
          ctx.beginPath();
          ctx.arc(sx(pp[0]), sy(pp[1]), 4, 0, Math.PI * 2);
          ctx.fillStyle = pink;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = palette.card;
          ctx.stroke();
        });
        // 标注
        var lx = clamp(sx(2009), plotL + 42, plotR - 42);
        var ly = sy(23) - 14;
        ctx.font = font(narrow ? 10.5 : 11.5, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = rgba(pink, zoomA);
        ctx.fillText('回升 +5 个百分点', lx, Math.max(plotT + 12, ly));
      }

      // 全景里的两个小回升标注
      var fullA = smoothRange(u, 0.58, 0.88);
      if (fullA > 0.01) {
        ctx.fillStyle = rgba(inkSoft, fullA);
        ctx.font = font(narrow ? 10 : 11);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        var tx = clamp(sx(2006.5), plotL + 40, plotR - 40);
        ctx.fillText('两处小回升', tx, Math.max(plotT + 16, sy(32)));
        [[2005, 18], [2009, 23]].forEach(function (pp) {
          ctx.beginPath();
          ctx.arc(sx(pp[0]), sy(pp[1]), 3.6, 0, Math.PI * 2);
          ctx.fillStyle = rgba(pink, fullA);
          ctx.fill();
        });
      }
      ctx.restore();

      // 缩略地图（只在拉近时出现）
      var mapA = 1 - smoothRange(u, 0.55, 0.9);
      if (mapA > 0.01) {
        var mw = narrow ? 92 : 136, mh = narrow ? 32 : 40;
        var mx = plotR - mw - 4, my = plotB - mh - 4;
        ctx.save();
        ctx.globalAlpha = mapA;
        roundRect(ctx, mx, my, mw, mh, 8);
        ctx.fillStyle = rgba(palette.card, 0.94);
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = palette['hair-strong'];
        ctx.stroke();
        // 全景曲线
        function mmx(year) { return mx + 4 + (year - 1800) / 220 * (mw - 8); }
        function mmy(val) { return my + mh - 4 - (val / 100) * (mh - 8); }
        ctx.beginPath();
        for (var q = 0; q <= 60; q++) {
          var y0 = 1800 + 220 * q / 60;
          var px = mmx(y0), py = mmy(valueAt(y0));
          if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = rgba(teal, 0.85);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // 视口
        var vx = mmx(clamp(X0, 1800, 2020)), vx2 = mmx(clamp(X1, 1800, 2020));
        var vy = mmy(clamp(Y1, 0, 100)), vy2 = mmy(clamp(Y0, 0, 100));
        ctx.fillStyle = rgba(pink, 0.16);
        ctx.fillRect(vx, vy, Math.max(2, vx2 - vx), Math.max(2, vy2 - vy));
        ctx.strokeStyle = pink;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(vx, vy, Math.max(2, vx2 - vx), Math.max(2, vy2 - vy));
        ctx.restore();
      }
    }

    var stage = createStage(canvas, paintLens);

    function syncLens() {
      var zoomed = L < 50;
      stateEl.textContent = zoomed ? '新闻镜头 · 局部放大' : '三百年视野';
      headline.classList.toggle('is-on', L < 35);
      note.innerHTML = zoomed
        ? '镜头只对着几年：一个小回升占满了画面，看起来像世界在变糟。'
        : '把镜头拉远：同一组数字，是三百年的一路下降——状态糟糕，趋势在变好。';
      canvas.setAttribute('aria-label', zoomed
        ? '局部放大的示意折线图：只看到几年里的一次小回升，看起来在上升。'
        : '示意折线图：三百年间极端贫困人口比例持续下降，局部有两处小回升。');
    }
    range.addEventListener('input', function () {
      L = clamp(Number(range.value), 0, 100);
      stage.redraw();
      syncLens();
    });
    syncLens();
  }

  /* ============================================================
     03 直线思维：曲线实验室
     ============================================================ */
  function initCurves() {
    var lab = document.getElementById('fv-curve-lab');
    var canvas = document.getElementById('fv-curve-canvas');
    if (!lab || !canvas) return;
    var nameEl = document.getElementById('fv-curve-name');
    var tagEl = document.getElementById('fv-curve-tag');
    var exEl = document.getElementById('fv-curve-ex');
    var btns = slice(lab.querySelectorAll('.fv-curve-btn'));

    var CURVES = {
      s: {
        name: 'S 型曲线', tag: '先慢 · 后快 · 再放平',
        ex: '例：一项新技术的普及、一种新习惯的养成——开始慢，中间快，最后慢慢放平。',
        color: 'teal',
        f: function (x) { return 1 / (1 + Math.exp(-9 * (x - 0.5))); }
      },
      slide: {
        name: '滑梯曲线', tag: '急降之后 · 落回平稳',
        ex: '有些东西会断崖式下降，然后落回平稳——它不是一条一直向下的直线。',
        color: 'blue',
        f: function (x) { return 1 - smoothRange(x, 0.26, 0.52); }
      },
      hump: {
        name: '驼峰曲线', tag: '先升 · 后降',
        ex: '有些事会先变好、再变差。别把中间的高度，当成永远的高度。',
        color: 'amber',
        f: function (x) { return Math.exp(-Math.pow((x - 0.5) / 0.2, 2)); }
      },
      double: {
        name: '倍增曲线', tag: '越涨越快',
        ex: '翻倍增长一开始不显眼，越往后越快——不要拿直线去外推它。',
        color: 'pink',
        f: function (x) { return (Math.pow(2, 6 * x) - 1) / 63; }
      },
      line: {
        name: '直线', tag: '最省事的想象，也最少见',
        ex: '没有孩子是按直线长高的。先问一句：这件事真的会一直按同样的速度走吗？',
        color: 'ink-soft',
        f: function (x) { return x; }
      }
    };
    var current = 's';
    var progress = 0;
    var anim = null;
    var seen = false;

    function normFn(fn) {
      var min = Infinity, max = -Infinity, i;
      for (i = 0; i <= 100; i++) {
        var v = fn(i / 100);
        if (v < min) min = v;
        if (v > max) max = v;
      }
      var span = max - min || 1;
      return function (x) { return (fn(x) - min) / span; };
    }
    Object.keys(CURVES).forEach(function (key) {
      CURVES[key].nf = normFn(CURVES[key].f);
      CURVES[key].spark = sparkPath(CURVES[key].nf);
    });
    function sparkPath(nf) {
      var d = '';
      for (var i = 0; i <= 24; i++) {
        var x = 3 + (i / 24) * 38;
        var y = 21 - nf(i / 24) * 18;
        d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      return d;
    }
    btns.forEach(function (b) {
      var c = CURVES[b.dataset.curve];
      var path = b.querySelector('.fv-spark path');
      if (c && path) path.setAttribute('d', c.spark);
    });

    function paintCurve(ctx, w, h) {
      if (!w || !h) return;
      var c = CURVES[current];
      var color = palette[c.color] || palette['ink-soft'];
      var narrow = w < 480;
      var padL = narrow ? 20 : 30, padR = narrow ? 14 : 22, padT = 22, padB = 32;
      var plotL = padL, plotR = w - padR, plotT = padT, plotB = h - padB;
      var plotW = plotR - plotL, plotH = plotB - plotT;

      // 网格
      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.hair;
      for (var gi = 1; gi <= 4; gi++) {
        var gx = plotL + plotW * gi / 4;
        ctx.beginPath(); ctx.moveTo(gx, plotT); ctx.lineTo(gx, plotB); ctx.stroke();
        if (gi < 4) {
          var gy = plotT + plotH * gi / 4;
          ctx.beginPath(); ctx.moveTo(plotL, gy); ctx.lineTo(plotR, gy); ctx.stroke();
        }
      }
      ctx.strokeStyle = palette['hair-strong'];
      ctx.beginPath();
      ctx.moveTo(plotL, plotB); ctx.lineTo(plotR, plotB);
      ctx.moveTo(plotL, plotT); ctx.lineTo(plotL, plotB);
      ctx.stroke();

      // 小标签
      ctx.fillStyle = palette['ink-soft'];
      ctx.font = font(narrow ? 9.5 : 10.5);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('示意', plotR, h - 8);
      ctx.textAlign = 'left';
      ctx.fillText('时间 →', plotL, h - 8);

      var p = clamp(progress, 0, 1);
      var N = 140;
      var maxIdx = Math.max(1, Math.round(p * N));
      var pts = [];
      for (var i = 0; i <= maxIdx; i++) {
        var u = i / N;
        pts.push([plotL + u * plotW, plotB - c.nf(u) * plotH]);
      }
      var isLine = current === 'line';

      if (!isLine) {
        var grad = ctx.createLinearGradient(0, plotT, 0, plotB);
        grad.addColorStop(0, rgba(color, 0.22));
        grad.addColorStop(1, rgba(color, 0.015));
        ctx.beginPath();
        ctx.moveTo(pts[0][0], plotB);
        for (var a = 0; a < pts.length; a++) ctx.lineTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[pts.length - 1][0], plotB);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }

      ctx.beginPath();
      for (var b = 0; b < pts.length; b++) {
        if (b === 0) ctx.moveTo(pts[b][0], pts[b][1]); else ctx.lineTo(pts[b][0], pts[b][1]);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = isLine ? 2.4 : 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (isLine) ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 曲线头部的光点
      var head = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(head[0], head[1], 11, 0, Math.PI * 2);
      ctx.fillStyle = rgba(color, 0.14);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(head[0], head[1], 4.6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = palette.card;
      ctx.stroke();
    }

    var stage = createStage(canvas, paintCurve);

    function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = null; } }
    function startDraw(animate) {
      stopAnim();
      if (!animate || reduceMotion) { progress = 1; stage.redraw(); return; }
      progress = 0;
      var start = performance.now();
      function step(now) {
        var k = Math.min(1, (now - start) / 850);
        progress = easeOutCubic(k);
        stage.redraw();
        if (k < 1) anim = requestAnimationFrame(step); else { anim = null; progress = 1; stage.redraw(); }
      }
      anim = requestAnimationFrame(step);
    }
    function selectCurve(id, animate) {
      if (!CURVES[id]) return;
      current = id;
      var c = CURVES[id];
      lab.dataset.curve = id;
      nameEl.textContent = c.name;
      tagEl.textContent = c.tag;
      exEl.textContent = c.ex;
      btns.forEach(function (b) {
        var on = b.dataset.curve === id;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      canvas.setAttribute('aria-label', c.name + '示意曲线：' + c.tag);
      startDraw(animate);
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { selectCurve(b.dataset.curve, true); });
    });

    whenVisible(lab, function (vis) {
      if (vis && !seen) {
        seen = true;
        startDraw(!reduceMotion);
      }
    }, 0.25);
    selectCurve('s', false);
  }

  /* ============================================================
     04 恐惧本能：风险坐标图
     ============================================================ */
  function initRisk() {
    var box = document.getElementById('fv-risk');
    var canvas = document.getElementById('fv-risk-canvas');
    if (!box || !canvas) return;
    var sev = document.getElementById('fv-sev');
    var prob = document.getElementById('fv-prob');
    var sevOut = document.getElementById('fv-sev-out');
    var probOut = document.getElementById('fv-prob-out');
    var scoreEl = document.getElementById('fv-risk-score');
    var zoneEl = document.getElementById('fv-risk-zone');
    var titleEl = document.getElementById('fv-risk-title');
    var textEl = document.getElementById('fv-risk-text');
    var msgEl = document.getElementById('fv-risk-msg');
    var presets = slice(box.querySelectorAll('.fv-chipbtn'));

    var ZONES = {
      low: { label: '低风险', title: '低风险。', text: '听起来吓人，未必真的危险——它可能只是很少发生，或后果有限。媒体会挑最吓人的事给你看。' },
      mid: { label: '需要掂量', title: '需要掂量。', text: '既别被吓住，也别不当回事：看看基础数据，再决定要不要行动。' },
      high: { label: '认真对待', title: '值得认真对待。', text: '但不要在恐惧里做决定：先冷静下来，再想清楚要做什么。' }
    };
    function zoneOf(score) { return score <= 20 ? 'low' : score <= 50 ? 'mid' : 'high'; }

    var S = 7, P = 2;
    var curS = S, curP = P;
    var anim = null;
    var geo = { plotL: 0, plotT: 0, size: 0, cell: 0 };

    function paintRisk(ctx, w, h) {
      if (!w || !h) return;
      var padL = 40, padR = 12, padT = 10, padB = 46;
      var size = Math.min(w - padL - padR, h - padT - padB);
      var plotL = padL + (w - padL - padR - size) / 2;
      var plotT = padT;
      var plotB = plotT + size;
      var cell = size / 10;
      geo = { plotL: plotL, plotT: plotT, size: size, cell: cell };
      var ink = palette.ink;
      var inkSoft = palette['ink-soft'];
      var zoneColor = { low: palette.teal, mid: palette.amber, high: palette.pink };

      // 100 个格子
      for (var s = 1; s <= 10; s++) {
        for (var p = 1; p <= 10; p++) {
          var sc = s * p;
          var z = zoneOf(sc);
          var alpha = 0.07 + 0.26 * Math.pow(sc / 100, 0.8);
          var x = plotL + (p - 1) * cell + 1.5;
          var y = plotB - s * cell + 1.5;
          roundRect(ctx, x, y, cell - 3, cell - 3, Math.min(7, cell * 0.22));
          ctx.fillStyle = rgba(zoneColor[z], alpha);
          ctx.fill();
        }
      }

      // 刻度与轴标题
      ctx.font = font(9.5);
      ctx.fillStyle = inkSoft;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (var k = 1; k <= 10; k++) {
        ctx.fillText(String(k), plotL + (k - 0.5) * cell, plotB + 13);
      }
      ctx.textAlign = 'right';
      for (var m = 1; m <= 10; m++) {
        ctx.fillText(String(m), plotL - 7, plotB - (m - 0.5) * cell);
      }
      ctx.font = font(10.5);
      ctx.textAlign = 'center';
      ctx.fillText('发生的可能性 →', plotL + size / 2, plotB + 32);
      ctx.save();
      ctx.translate(12, plotT + size / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('危险程度 →', 0, 0);
      ctx.restore();

      // 当前点
      var px = plotL + (curP - 0.5) * cell;
      var py = plotB - (curS - 0.5) * cell;
      var color = zoneColor[zoneOf(S * P)];
      ctx.save();
      ctx.strokeStyle = rgba(color, 0.55);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(plotL, py);
      ctx.moveTo(px, py); ctx.lineTo(px, plotB);
      ctx.stroke();
      ctx.setLineDash([]);
      // 光晕
      var g = ctx.createRadialGradient(px, py, 2, px, py, 30);
      g.addColorStop(0, rgba(color, 0.42));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 30, 0, Math.PI * 2);
      ctx.fill();
      // 外圈与内点
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fillStyle = palette.card;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    var stage = createStage(canvas, paintRisk);

    function syncRisk() {
      var score = S * P;
      var z = zoneOf(score);
      var info = ZONES[z];
      sev.value = String(S);
      prob.value = String(P);
      sevOut.textContent = S + ' / 10';
      probOut.textContent = P + ' / 10';
      scoreEl.textContent = String(score);
      zoneEl.textContent = info.label;
      titleEl.textContent = info.title;
      textEl.textContent = info.text;
      box.dataset.zone = z;
      presets.forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.preset === S + ',' + P);
      });
      canvas.setAttribute('aria-label', '风险坐标图：当前可能性 ' + P + '，危险程度 ' + S + '，风险值 ' + score + '，属于' + info.label + '。');
      canvas.setAttribute('aria-describedby', 'fv-risk-msg');
    }

    function animateMarker() {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      if (reduceMotion) { curS = S; curP = P; stage.redraw(); return; }
      var fromS = curS, fromP = curP, start = performance.now();
      function step(now) {
        var k = Math.min(1, (now - start) / 320);
        var e = easeOutCubic(k);
        curS = lerp(fromS, S, e);
        curP = lerp(fromP, P, e);
        stage.redraw();
        if (k < 1) anim = requestAnimationFrame(step); else { anim = null; curS = S; curP = P; stage.redraw(); }
      }
      anim = requestAnimationFrame(step);
    }

    function setValues(s, p, animate) {
      S = clamp(Math.round(s), 1, 10);
      P = clamp(Math.round(p), 1, 10);
      syncRisk();
      if (animate) animateMarker();
      else { curS = S; curP = P; stage.redraw(); }
    }
    sev.addEventListener('input', function () { setValues(Number(sev.value), P, true); });
    prob.addEventListener('input', function () { setValues(S, Number(prob.value), true); });
    presets.forEach(function (b) {
      b.addEventListener('click', function () {
        var parts = b.dataset.preset.split(',');
        setValues(Number(parts[0]), Number(parts[1]), true);
      });
    });

    // 直接在图上拖点
    var dragging = false;
    function fromPointer(e) {
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (!geo.size) return null;
      var p = (x - geo.plotL) / geo.cell + 0.5;
      var s = (geo.plotT + geo.size - y) / geo.cell + 0.5;
      if (p < 0.2 || p > 10.8 || s < 0.2 || s > 10.8) return null;
      return [clamp(Math.round(p), 1, 10), clamp(Math.round(s), 1, 10)];
    }
    canvas.addEventListener('pointerdown', function (e) {
      var v = fromPointer(e);
      if (!v) return;
      dragging = true;
      if (e.pointerType !== 'touch') e.preventDefault();
      setValues(v[1], v[0], true);
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var v = fromPointer(e);
      if (v) setValues(v[1], v[0], true);
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    window.addEventListener('pointercancel', function () { dragging = false; });

    setValues(7, 2, false);
  }

  /* ============================================================
     05 规模错觉：三种看法
     ============================================================ */
  function initTabs() {
    var tabs = slice(document.querySelectorAll('.fv-tab'));
    if (!tabs.length) return;
    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    function selectTab(idx, focus) {
      tabs.forEach(function (tab, i) {
        var on = i === idx;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.setAttribute('tabindex', on ? '0' : '-1');
        if (panes[i]) panes[i].hidden = !on;
      });
      if (focus && tabs[idx]) tabs[idx].focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(i, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next != null) {
          e.preventDefault();
          selectTab(next, true);
        }
      });
    });

    // 比例：看人数还是看比例
    var ratio = document.getElementById('fv-ratio');
    if (ratio) {
      var rBtns = slice(ratio.querySelectorAll('[data-ratio]'));
      var cap = document.getElementById('fv-ratio-cap');
      var fills = slice(ratio.querySelectorAll('.fv-ratio__fill'));
      var vals = slice(ratio.querySelectorAll('.fv-ratio__val'));
      function setRatio(mode) {
        rBtns.forEach(function (b) {
          var on = b.dataset.ratio === mode;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        fills.forEach(function (f) { f.style.width = f.dataset[mode]; });
        vals.forEach(function (v) { v.textContent = v.dataset[mode]; });
        cap.innerHTML = mode === 'count'
          ? '看人数：B 组 150 人，是 A 组 30 人的 5 倍。<strong>先别急着下结论。</strong>'
          : '做除法：A 组 15%，是 B 组 7.5% 的 2 倍——<strong>换成比例，结论反了过来。</strong>';
      }
      rBtns.forEach(function (b) {
        b.addEventListener('click', function () { setRatio(b.dataset.ratio); });
      });
    }
  }

  /* ============================================================
     06 以偏概全：重新分类实验
     ============================================================ */
  function initSort() {
    var box = document.getElementById('fv-sort');
    var canvas = document.getElementById('fv-sort-canvas');
    if (!box || !canvas) return;
    var noteEl = document.getElementById('fv-sort-note');
    var btns = slice(box.querySelectorAll('[data-sort]'));
    var SHAPE_NAMES = ['圆形', '方形', '三角'];
    var COLOR_KEYS = ['blue', 'pink', 'amber'];
    var SIZE_NAMES = ['小', '中', '大'];
    var NOTES = {
      mixed: '先把它们混在一起——现在，你打算按什么来分类？',
      shape: '按形状分：每个「圆形」里，还有大小、颜色的不同——同一类中找不同。',
      color: '按颜色分：不同形状的它们聚到了一起——不同类中找相同。',
      size: '按大小分：大、中、小各自成类，可每一类里，形状和颜色仍然各不相同。'
    };
    var items = [];
    for (var si = 0; si < 3; si++) {
      for (var ci = 0; ci < 3; ci++) {
        for (var zi = 0; zi < 3; zi++) {
          items.push({ shape: si, color: ci, size: zi, x: 0, y: 0, seed: si * 9 + ci * 3 + zi + 1 });
        }
      }
    }
    var mode = 'mixed';
    var layout = null;
    var panelT = 0;
    var raf = null;
    var stage;

    function computeLayout(w, h) {
      if (mode === 'mixed') {
        var cols = w < 560 ? 6 : 9, rows = Math.ceil(27 / cols);
        var padX = Math.max(20, w * 0.045), padY = Math.max(18, h * 0.06);
        var cw = (w - padX * 2) / cols, ch = (h - padY * 2) / rows;
        var jitter = Math.min(cw, ch) * 0.18;
        var pos = [];
        var order = items.map(function (it, idx) { return idx; }).sort(function (a, b) {
          return seeded(items[a].seed * 0.77 + 9) - seeded(items[b].seed * 0.77 + 9);
        });
        order.forEach(function (idx, k) {
          var it = items[idx];
          var c = k % cols, r = Math.floor(k / cols);
          var inRow = Math.min(cols, 27 - r * cols);
          var rowW = inRow * cw;
          var cx = (w - rowW) / 2 + (c + 0.5) * cw;
          var cy = padY + (r + 0.5) * ch;
          var jx = (seeded(it.seed * 1.7 + 2) - 0.5) * 2 * jitter;
          var jy = (seeded(it.seed * 2.3 + 5) - 0.5) * 2 * jitter;
          pos[idx] = [cx + jx, cy + jy];
        });
        return { pos: pos, groups: null };
      }
      var key = mode === 'shape' ? 'shape' : mode === 'color' ? 'color' : 'size';
      var padX2 = w < 560 ? 8 : 14, gap = w < 560 ? 6 : 12;
      var colW = (w - padX2 * 2 - gap * 2) / 3;
      var panelTop = 6, panelBottom = h - 8;
      var gridTop = panelTop + 32, gridBottom = panelBottom - 8;
      var cell = Math.min(colW * 0.84 / 3, (gridBottom - gridTop) / 3);
      var buckets = [[], [], []];
      items.forEach(function (it, i) { buckets[it[key]].push(i); });
      var labels, colors;
      if (mode === 'shape') { labels = SHAPE_NAMES; colors = [null, null, null]; }
      else if (mode === 'color') { labels = ['蓝', '粉', '橙']; colors = ['blue', 'pink', 'amber']; }
      else { labels = SIZE_NAMES; colors = [null, null, null]; }
      var pos = new Array(27);
      var groups = [];
      for (var g = 0; g < 3; g++) {
        var gx0 = padX2 + g * (colW + gap);
        groups.push({
          x: gx0, y: panelTop, w: colW, h: panelBottom - panelTop,
          color: colors[g], label: labels[g] + ' · ' + buckets[g].length
        });
        var gridW = cell * 3;
        var startX = gx0 + (colW - gridW) / 2;
        var startY = gridTop + (gridBottom - gridTop - cell * 3) / 2;
        buckets[g].forEach(function (itIdx, k) {
          var col = k % 3, row = Math.floor(k / 3);
          pos[itIdx] = [startX + (col + 0.5) * cell, startY + (row + 0.5) * cell];
        });
      }
      return { pos: pos, groups: groups };
    }

    function paintSort(ctx, w, h) {
      if (!w || !h || !layout) return;
      var rBase = clamp(w / 86, 6, 10.5);
      if (layout.groups && panelT > 0.01) {
        ctx.save();
        ctx.globalAlpha = panelT;
        layout.groups.forEach(function (g) {
          var col = g.color ? palette[g.color] : null;
          roundRect(ctx, g.x, g.y, g.w, g.h, 18);
          ctx.fillStyle = col ? rgba(col, 0.07) : rgba(palette['paper-deep'], 0.6);
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = col ? rgba(col, 0.22) : palette.hair;
          ctx.stroke();
          ctx.font = font(w < 480 ? 11 : 12.5, 700, true);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = col || palette.ink;
          ctx.fillText(g.label, g.x + g.w / 2, g.y + 19);
        });
        ctx.restore();
      }
      items.forEach(function (it) {
        var col = palette[COLOR_KEYS[it.color]];
        var r = rBase * [0.62, 0.82, 1][it.size];
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.94;
        if (it.shape === 0) {
          ctx.beginPath();
          ctx.arc(it.x, it.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (it.shape === 1) {
          roundRect(ctx, it.x - r, it.y - r, r * 2, r * 2, r * 0.32);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(it.x, it.y - r * 1.08);
          ctx.lineTo(it.x + r, it.y + r * 0.82);
          ctx.lineTo(it.x - r, it.y + r * 0.82);
          ctx.closePath();
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
    }

    function snapToLayout() {
      if (!layout) return;
      items.forEach(function (it, i) {
        it.x = layout.pos[i][0];
        it.y = layout.pos[i][1];
      });
      panelT = mode === 'mixed' ? 0 : 1;
    }

    stage = createStage(canvas, paintSort);
    layout = computeLayout(stage.info.w, stage.info.h);
    snapToLayout();
    stage.redraw();

    function stopAnim() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

    function setMode(next) {
      if (!NOTES[next]) return;
      if (next === mode) return;
      mode = next;
      btns.forEach(function (b) {
        var on = b.dataset.sort === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      noteEl.textContent = NOTES[mode];
      var w = stage.info.w, h = stage.info.h;
      if (!w || !h) return;
      var from = items.map(function (it) { return [it.x, it.y]; });
      layout = computeLayout(w, h);
      stopAnim();
      if (reduceMotion) {
        snapToLayout();
        stage.redraw();
        return;
      }
      var pFrom = panelT, pTo = mode === 'mixed' ? 0 : 1;
      var start = performance.now(), dur = 760;
      function step(now) {
        var t = Math.min(1, (now - start) / dur);
        items.forEach(function (it, i) {
          var k = easeInOutCubic(clamp((t - i * 0.004) / (1 - 26 * 0.004), 0, 1));
          it.x = lerp(from[i][0], layout.pos[i][0], k);
          it.y = lerp(from[i][1], layout.pos[i][1], k);
        });
        panelT = lerp(pFrom, pTo, easeInOutCubic(t));
        stage.redraw();
        if (t < 1) raf = requestAnimationFrame(step);
        else {
          raf = null;
          snapToLayout();
          stage.redraw();
        }
      }
      raf = requestAnimationFrame(step);
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.sort); });
    });

    // 尺寸变化时重排（当前动画之后）
    function relayout() {
      var w = stage.info.w, h = stage.info.h;
      if (!w || !h) return;
      stopAnim();
      layout = computeLayout(w, h);
      snapToLayout();
      stage.redraw();
    }
    if ('ResizeObserver' in window) {
      var lastW = stage.info.w, lastH = stage.info.h;
      var ro = new ResizeObserver(function () {
        if (stage.info.w !== lastW || stage.info.h !== lastH) {
          lastW = stage.info.w;
          lastH = stage.info.h;
          relayout();
        }
      });
      ro.observe(canvas);
    } else {
      window.addEventListener('resize', relayout);
    }
  }

  /* ============================================================
     07 命中注定：时间取景框
     ============================================================ */
  function initSand() {
    var canvas = document.getElementById('fv-sand-canvas');
    var range = document.getElementById('fv-sand-range');
    var yearsEl = document.getElementById('fv-sand-years');
    var note = document.getElementById('fv-sand-note');
    if (!canvas || !range) return;
    var years = 5;

    function valueAt(u) { return 18 + 40 * Math.pow(clamp(u, 0, 1), 1.35); }
    function niceStep(span, target) {
      var cands = [1, 2, 5, 10, 20, 25, 50, 100];
      for (var i = 0; i < cands.length; i++) {
        if (span / cands[i] <= target) return cands[i];
      }
      return 100;
    }

    function paintSand(ctx, w, h) {
      if (!w || !h) return;
      var narrow = w < 480;
      var padL = narrow ? 34 : 44, padR = narrow ? 14 : 22;
      var padT = 24, padB = narrow ? 30 : 34;
      var plotL = padL, plotR = w - padR, plotT = padT, plotB = h - padB;
      var plotW = plotR - plotL, plotH = plotB - plotT;
      var yMin = 0, yMax = 64;
      var ink = palette.ink, inkSoft = palette['ink-soft'];
      var amber = palette.amber;
      var card = palette.card;

      function sx(u) { return plotL + u * plotW; }
      function sy(v) { return plotB - (v - yMin) / (yMax - yMin) * plotH; }

      // 水平网格与刻度
      var step = 20;
      ctx.font = font(narrow ? 9.5 : 10.5);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (var v = 0; v <= 60; v += step) {
        var gy = sy(v);
        ctx.strokeStyle = v === 0 ? palette['hair-strong'] : palette.hair;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotL, gy);
        ctx.lineTo(plotR, gy);
        ctx.stroke();
        ctx.fillStyle = inkSoft;
        ctx.fillText(String(v), plotL - 7, gy);
      }
      // 横轴刻度
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      [[0, '30 年前'], [1 / 3, '20 年前'], [2 / 3, '10 年前'], [1, '今天']].forEach(function (lab) {
        var x = sx(lab[0]);
        if (lab[0] === 1) ctx.textAlign = 'right';
        else if (lab[0] === 0) ctx.textAlign = 'left';
        else ctx.textAlign = 'center';
        ctx.fillStyle = inkSoft;
        ctx.fillText(lab[1], x, plotB + (narrow ? 16 : 18));
      });
      ctx.textAlign = 'left';
      ctx.fillStyle = inkSoft;
      ctx.font = font(narrow ? 9.5 : 10.5);
      ctx.fillText('示意曲线', plotL, 14);

      // 整条曲线（淡）
      function drawCurve(u0, u1, color, width, alpha, fill) {
        var N = 90, pts = [];
        for (var i = 0; i <= N; i++) {
          var u = u0 + (u1 - u0) * i / N;
          pts.push([sx(u), sy(valueAt(u))]);
        }
        if (fill) {
          var grad = ctx.createLinearGradient(0, plotT, 0, plotB);
          grad.addColorStop(0, rgba(color, 0.22 * alpha));
          grad.addColorStop(1, rgba(color, 0.02 * alpha));
          ctx.beginPath();
          ctx.moveTo(pts[0][0], plotB);
          for (var a = 0; a < pts.length; a++) ctx.lineTo(pts[a][0], pts[a][1]);
          ctx.lineTo(pts[pts.length - 1][0], plotB);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
        }
        ctx.beginPath();
        for (var b = 0; b < pts.length; b++) {
          if (b === 0) ctx.moveTo(pts[b][0], pts[b][1]); else ctx.lineTo(pts[b][0], pts[b][1]);
        }
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
        return pts;
      }
      // 淡化的全貌
      drawCurve(0, 1, amber, 1.8, 0.32, false);

      var u0 = 1 - years / 30;
      // 取景框
      var wx0 = sx(u0), wx1 = sx(1);
      ctx.fillStyle = rgba(amber, 0.05);
      ctx.fillRect(wx0, plotT, wx1 - wx0, plotH);
      ctx.strokeStyle = rgba(amber, 0.55);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(wx0, plotT + 4);
      ctx.lineTo(wx0, plotB);
      ctx.stroke();
      ctx.setLineDash([]);

      // 窗口内的曲线
      var activePts = drawCurve(u0, 1, amber, 3, 1, true);
      // 今天点
      var endPt = activePts[activePts.length - 1];
      ctx.beginPath();
      ctx.arc(endPt[0], endPt[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = amber;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = card;
      ctx.stroke();

      // 竖直括号 + 标签
      var delta = valueAt(1) - valueAt(u0);
      var yTop = sy(valueAt(1)), yBot = sy(valueAt(u0));
      var bx = wx0 + (narrow ? 9 : 13);
      ctx.strokeStyle = amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - 4, yTop); ctx.lineTo(bx, yTop);
      ctx.lineTo(bx, yBot); ctx.lineTo(bx - 4, yBot);
      ctx.stroke();
      [yTop, yBot].forEach(function (yy) {
        ctx.beginPath();
        ctx.arc(bx, yy, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = amber;
        ctx.fill();
      });

      var label = '这 ' + years + ' 年：+' + Math.round(delta);
      var labelFont = font(narrow ? 11 : 12, 700);
      ctx.font = labelFont;
      var tw = ctx.measureText(label).width;
      var pillW = tw + 18, pillH = narrow ? 22 : 25;
      var pillX = bx + 10;
      if (pillX + pillW > plotR - 2) pillX = bx - 10 - pillW;
      if (pillX < plotL + 2) pillX = plotL + 2;
      var midY = (yTop + yBot) / 2;
      var pillY = clamp(midY - pillH / 2, plotT + 2, plotB - pillH - 2);
      // 连接线
      ctx.strokeStyle = rgba(amber, 0.5);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + (pillX > bx ? 4 : -4), clamp(midY, plotT, plotB));
      ctx.lineTo(pillX > bx ? pillX : pillX + pillW, clamp(midY, plotT, plotB));
      ctx.stroke();
      roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fillStyle = card;
      ctx.fill();
      ctx.strokeStyle = rgba(amber, 0.65);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = amber;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    }

    var stage = createStage(canvas, paintSand);
    function syncSand() {
      yearsEl.textContent = String(years);
      range.value = String(years);
      note.innerHTML = years <= 10
        ? '「它不会变的吧」——窗口太短，变化藏了起来。把取景框往左拉。'
        : years < 22
          ? '窗口再拉远一点……缓慢的改变开始显形。'
          : '拉远看：每年一小步，几十年就是一大步——<b>缓慢的改变，也是改变</b>。';
      canvas.setAttribute('aria-label', '示意曲线：观察窗口是最近 ' + years + ' 年，这 ' + years + ' 年里数值大约变化了 ' + Math.round(valueAt(1) - valueAt(1 - years / 30)) + '。');
    }
    range.addEventListener('input', function () {
      years = clamp(Number(range.value), 5, 30);
      stage.redraw();
      syncSand();
    });
    syncSand();
  }

  /* ============================================================
     08 单一视角：一整箱工具
     ============================================================ */
  function initTools() {
    var box = document.getElementById('fv-toolbox');
    if (!box) return;
    var modeBtns = slice(box.querySelectorAll('[data-tool-mode]'));
    var tools = slice(box.querySelectorAll('[data-tool]'));
    var verdict = document.getElementById('fv-tool-verdict');
    var caption = document.getElementById('fv-tool-caption');
    var INFO = {
      hammer: { name: '锤子', desc: '你擅长什么，就容易看什么都是钉子。单一视角，会限制想象力。' },
      lens: { name: '放大镜', desc: '关注数字：没有数字，我们无法了解世界。' },
      wrench: { name: '扳手', desc: '检查想法：去找意见不同的人，专门找自己想法的不足之处。' },
      driver: { name: '改锥', desc: '走出领域：你的经验只在你的领域有用；专业之外，保持谦逊。' },
      ruler: { name: '卷尺', desc: '具体分析：具体问题，具体分析；世界是复杂的，没有万能公式。' },
      eraser: { name: '橡皮', desc: '擦掉简单方案：简单的方案很诱人，小心它盖住了复杂性。' }
    };
    var mode = 'hammer';
    var active = null;
    var hovered = null;

    function render() {
      box.dataset.mode = mode;
      modeBtns.forEach(function (b) {
        var on = b.dataset.toolMode === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      tools.forEach(function (t) {
        var on = mode === 'hammer' ? t.dataset.tool === 'hammer' : active === t.dataset.tool;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (mode === 'hammer') {
        verdict.textContent = '手里只有锤子，看什么都像钉子。';
        caption.textContent = INFO.hammer.desc;
      } else {
        verdict.textContent = '换一件工具，就多一个看世界的角度。';
        var focusId = hovered || active;
        caption.textContent = focusId ? INFO[focusId].name + '：' + INFO[focusId].desc : '点一件工具，看看它提醒我们什么。';
      }
    }
    modeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.toolMode;
        if (mode === 'full' && !active) active = null;
        hovered = null;
        render();
      });
    });
    tools.forEach(function (t) {
      var id = t.dataset.tool;
      t.addEventListener('click', function () {
        if (mode === 'hammer' && id !== 'hammer') {
          mode = 'full';
          active = id;
        } else if (mode === 'hammer' && id === 'hammer') {
          active = 'hammer';
        } else {
          active = id;
        }
        hovered = null;
        render();
      });
      t.addEventListener('mouseenter', function () {
        hovered = id;
        if (mode === 'full') render();
      });
      t.addEventListener('mouseleave', function () {
        if (hovered === id) hovered = null;
        if (mode === 'full') render();
      });
      t.addEventListener('focus', function () {
        hovered = id;
        if (mode === 'full') render();
      });
      t.addEventListener('blur', function () {
        if (hovered === id) hovered = null;
        if (mode === 'full') render();
      });
    });
    render();
  }

  /* ============================================================
     09 归咎他人：两条路
     ============================================================ */
  function initCause() {
    var canvas = document.getElementById('fv-cause-canvas');
    if (!canvas) return;
    var box = canvas.parentNode;
    var focus = null;
    var time = 0;
    var running = false;
    var visible = false;
    var lastTs = 0;
    var raf = null;
    var stage;

    function geometry(w, h) {
      var narrow = w < 560;
      var marginX = narrow ? 8 : 18;
      var startW = narrow ? 62 : 96, startH = narrow ? 40 : 46;
      var cy = h / 2;
      var laneGap = narrow ? 58 : 64;
      var topY = cy - laneGap, botY = cy + laneGap;
      var nodeH = narrow ? 44 : 50;
      var arrowGap = narrow ? 10 : 24;
      var laneStartX = marginX + startW + arrowGap;
      var available = w - marginX - laneStartX;
      var gapN = narrow ? 7 : 20;
      var nodeW = Math.min(116, (available - 2 * gapN) / 3);
      nodeW = Math.max(56, nodeW);
      var lanesTotal = 3 * nodeW + 2 * gapN;
      var laneX0 = laneStartX + Math.max(0, (available - lanesTotal) / 2);
      return {
        narrow: narrow, marginX: marginX, startW: startW, startH: startH,
        cy: cy, topY: topY, botY: botY, nodeH: nodeH, nodeW: nodeW,
        gapN: gapN, laneX0: laneX0,
        xs: [laneX0, laneX0 + nodeW + gapN, laneX0 + 2 * (nodeW + gapN)]
      };
    }

    function drawNode(ctx, x, y, w, h, text, color, soft, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      roundRect(ctx, x - w / 2, y - h / 2, w, h, 13);
      ctx.fillStyle = rgba(soft, 0.92);
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = rgba(color, 0.5);
      ctx.stroke();
      ctx.fillStyle = palette.ink;
      ctx.font = font(g.narrow ? 10.5 : 12.5, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    }

    var g = null;
    function buildScene(w, h) {
      var geo = geometry(w, h);
      g = geo;
      var topY = geo.topY, botY = geo.botY, nw = geo.nodeW, nh = geo.nodeH;
      var x1 = geo.xs[0], x2 = geo.xs[1], x3 = geo.xs[2];
      var startRight = geo.marginX + geo.startW;
      var splitTop = cubicPath([startRight, geo.cy - 6], [startRight + (geo.narrow ? 22 : 44), geo.cy - 6], [x1 - nw / 2 - (geo.narrow ? 18 : 38), topY], [x1 - nw / 2 - 2, topY]);
      var splitBottom = cubicPath([startRight, geo.cy + 6], [startRight + (geo.narrow ? 22 : 44), geo.cy + 6], [x1 - nw / 2 - (geo.narrow ? 18 : 38), botY], [x1 - nw / 2 - 2, botY]);
      var top1 = linePath([x1 + nw / 2 + 4, topY], [x2 - nw / 2 - 4, topY]);
      var top2 = linePath([x2 + nw / 2 + 4, topY], [x3 - nw / 2 - 4, topY]);
      var bot1 = linePath([x1 + nw / 2 + 4, botY], [x2 - nw / 2 - 4, botY]);
      var bot2 = linePath([x2 + nw / 2 + 4, botY], [x3 - nw / 2 - 4, botY]);
      var loopCtrlY = topY - nh / 2 - (geo.narrow ? 32 : 44);
      var loop = cubicPath([x3, topY - nh / 2 - 2], [x3, loopCtrlY], [x1, loopCtrlY], [x1, topY - nh / 2 - 2]);
      return {
        geo: geo, splitTop: splitTop, splitBottom: splitBottom,
        top1: top1, top2: top2, bot1: bot1, bot2: bot2, loop: loop,
        loopCtrlY: loopCtrlY, topY: topY, botY: botY,
        x1: x1, x2: x2, x3: x3, nw: nw, nh: nh
      };
    }

    function paintCause(ctx, w, h) {
      if (!w || !h) return;
      var S = buildScene(w, h);
      var geo = S.geo;
      var pink = palette.pink, teal = palette.teal;
      var pinkSoft = palette['pink-soft'], tealSoft = palette['teal-soft'];
      var inkSoft = palette['ink-soft'];
      var alphaTop = focus === 'bottom' ? 0.26 : 1;
      var alphaBot = focus === 'top' ? 0.26 : 1;

      // 起点
      roundRect(ctx, geo.marginX, geo.cy - geo.startH / 2, geo.startW, geo.startH, 13);
      ctx.fillStyle = palette['card-soft'];
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = palette['hair-strong'];
      ctx.stroke();
      ctx.fillStyle = palette.ink;
      ctx.font = font(geo.narrow ? 10.5 : 12.5, 600);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('坏事发生', geo.marginX + geo.startW / 2, geo.cy + 0.5);

      // 线路
      function drawConnector(path, color, alpha, arrowSize) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (var i = 0; i < path.pts.length; i++) {
          if (i === 0) ctx.moveTo(path.pts[i][0], path.pts[i][1]);
          else ctx.lineTo(path.pts[i][0], path.pts[i][1]);
        }
        ctx.strokeStyle = rgba(color, 0.75);
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();
        var a = path.pts[path.pts.length - 2], b = path.pts[path.pts.length - 1];
        arrowHead(ctx, b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), arrowSize || 7, rgba(color, 0.85));
        ctx.restore();
      }
      drawConnector(S.splitTop, pink, alphaTop);
      drawConnector(S.splitBottom, teal, alphaBot);
      drawConnector(S.top1, pink, alphaTop);
      drawConnector(S.top2, pink, alphaTop);
      drawConnector(S.bot1, teal, alphaBot);
      drawConnector(S.bot2, teal, alphaBot);
      // 循环弧
      ctx.save();
      ctx.globalAlpha = alphaTop;
      ctx.beginPath();
      for (var i = 0; i < S.loop.pts.length; i++) {
        if (i === 0) ctx.moveTo(S.loop.pts[i][0], S.loop.pts[i][1]);
        else ctx.lineTo(S.loop.pts[i][0], S.loop.pts[i][1]);
      }
      ctx.strokeStyle = rgba(pink, 0.65);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      var la = S.loop.pts[S.loop.pts.length - 2], lb = S.loop.pts[S.loop.pts.length - 1];
      arrowHead(ctx, lb[0], lb[1], Math.atan2(lb[1] - la[1], lb[0] - la[0]), 7, rgba(pink, 0.85));
      // 弧上标签
      var mid = pointAt(S.loop, 0.52);
      var labelText = '原地打转';
      ctx.font = font(geo.narrow ? 10 : 11, 700);
      var tw = ctx.measureText(labelText).width;
      var pw = tw + 16, ph = 21;
      roundRect(ctx, mid[0] - pw / 2, mid[1] - ph / 2, pw, ph, 10.5);
      ctx.fillStyle = palette.card;
      ctx.fill();
      ctx.strokeStyle = rgba(pink, 0.5);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = pink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, mid[0], mid[1] + 0.5);
      ctx.restore();

      // 节点
      var topNodes = ['找替罪羊', '出了口气', '问题照旧'];
      var botNodes = ['找系统原因', '改进系统', '防止下次'];
      var xs = [S.x1, S.x2, S.x3];
      for (var n = 0; n < 3; n++) {
        drawNode(ctx, xs[n], S.topY, S.nw, S.nh, topNodes[n], pink, pinkSoft, alphaTop);
        drawNode(ctx, xs[n], S.botY, S.nw, S.nh, botNodes[n], teal, tealSoft, alphaBot);
      }
      // 右下角对勾
      var checkX = S.x3 + S.nw / 2 + 20, checkY = S.botY;
      if (checkX + 11 < w - 2) {
        ctx.save();
        ctx.globalAlpha = alphaBot;
        ctx.beginPath();
        ctx.arc(checkX, checkY, 10, 0, Math.PI * 2);
        ctx.fillStyle = rgba(teal, 0.14);
        ctx.fill();
        ctx.strokeStyle = teal;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(checkX - 4.5, checkY + 0.5);
        ctx.lineTo(checkX - 1, checkY + 4);
        ctx.lineTo(checkX + 5, checkY - 3.5);
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // 流动粒子
      var segments = [
        { path: S.splitTop, color: pink, alpha: alphaTop },
        { path: S.top1, color: pink, alpha: alphaTop },
        { path: S.top2, color: pink, alpha: alphaTop },
        { path: S.loop, color: pink, alpha: alphaTop },
        { path: S.splitBottom, color: teal, alpha: alphaBot },
        { path: S.bot1, color: teal, alpha: alphaBot },
        { path: S.bot2, color: teal, alpha: alphaBot }
      ];
      segments.forEach(function (seg, si) {
        for (var k = 0; k < 2; k++) {
          var ph = (time * 0.24 + si * 0.17 + k * 0.5) % 1;
          var edge = Math.min(1, ph * 8, (1 - ph) * 8);
          if (edge <= 0) continue;
          var pos = pointAt(seg.path, ph);
          ctx.save();
          ctx.globalAlpha = seg.alpha * edge;
          ctx.beginPath();
          ctx.arc(pos[0], pos[1], geo.narrow ? 2 : 2.5, 0, Math.PI * 2);
          ctx.fillStyle = seg.color;
          ctx.fill();
          ctx.restore();
        }
      });
    }

    stage = createStage(canvas, function (ctx, w, h) { paintCause(ctx, w, h); });

    function frame(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;
      time += dt;
      if (!reduceMotion) {
        stage.redraw();
        raf = requestAnimationFrame(frame);
      }
    }
    function startLoop() {
      if (running || reduceMotion) return;
      running = true;
      lastTs = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stopLoop() {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }
    whenVisible(canvas, function (vis) {
      visible = vis;
      if (vis) {
        if (reduceMotion) stage.redraw();
        else startLoop();
      } else {
        stopLoop();
      }
    }, 0.2);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop();
      else if (visible) startLoop();
    });

    function focusFromY(clientY) {
      var rect = canvas.getBoundingClientRect();
      var y = clientY - rect.top;
      var cy = rect.height / 2;
      if (y < cy - 18) return 'top';
      if (y > cy + 18) return 'bottom';
      return null;
    }
    canvas.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var next = focusFromY(e.clientY);
      if (next !== focus) {
        focus = next;
        if (reduceMotion) stage.redraw();
      }
    });
    canvas.addEventListener('pointerleave', function () {
      if (focus !== null) {
        focus = null;
        if (reduceMotion) stage.redraw();
      }
    });
    canvas.addEventListener('pointerdown', function (e) {
      var next = focusFromY(e.clientY);
      focus = (focus === next) ? null : next;
      if (reduceMotion) stage.redraw();
    });
  }

  /* ============================================================
     10 情急生乱：三维十本能星图
     ============================================================ */
  function initHub() {
    var box = document.getElementById('fv-hub');
    var canvas = document.getElementById('fv-hub-canvas');
    if (!box || !canvas) return;
    var toggleBtn = document.getElementById('fv-hub-toggle');
    var statusEl = document.getElementById('fv-hub-status');
    var ctx = canvas.getContext('2d');
    var info = { w: 0, h: 0, dpr: 0 };

    var NODES = [
      { ch: 1, name: '一分为二', color: 'blue' },
      { ch: 2, name: '负面思维', color: 'pink' },
      { ch: 3, name: '直线思维', color: 'teal' },
      { ch: 4, name: '恐惧本能', color: 'amber' },
      { ch: 5, name: '规模错觉', color: 'blue' },
      { ch: 6, name: '以偏概全', color: 'teal' },
      { ch: 7, name: '命中注定', color: 'amber' },
      { ch: 8, name: '单一视角', color: 'pink' },
      { ch: 9, name: '归咎他人', color: 'teal' }
    ];
    NODES.forEach(function (n, i) {
      n.angle = -Math.PI / 2 + i * Math.PI * 2 / NODES.length;
      n.lift = Math.sin(i * 2.1 + 0.4) * 0.07;
    });

    var yaw = -0.35;
    var pitch = 0.62;
    var time = 0;
    var lastTs = 0;
    var alarm = 0;
    var alarmTarget = 0;
    var hoverId = null;
    var hoverCenter = false;
    var visible = false;
    var raf = null;
    var running = false;
    var lastInteract = 0;
    var dragging = false;
    var pointerActive = false;
    var pointerMoved = false;
    var downX = 0, downY = 0, downYaw = 0, downPitch = 0;
    var proj = { nodes: [], cx: 0, cy: 0, rc: 0, w: 0, h: 0 };

    function fit() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      var w = Math.round(rect.width), h = Math.round(rect.height);
      var dpr = Math.min(window.devicePixelRatio || 1, 2.25);
      if (info.w === w && info.h === h && info.dpr === dpr) return true;
      info.w = w; info.h = h; info.dpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      return true;
    }

    function drawFrame(ts) {
      if (!fit()) return;
      var w = info.w, h = info.h;
      if (!w || !h) return;
      ctx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      var narrow = w < 480;
      var cx = w / 2, cy = h * 0.49;
      var R = Math.min((w / 2 - 72) / 0.95, h * 0.37);
      R = Math.max(74, R);
      var rc = narrow ? 24 : 30;
      var sinP = Math.sin(pitch), cosP = Math.cos(pitch);
      var focal = R * 2.75;
      var ink = palette.ink, inkSoft = palette['ink-soft'];
      var card = palette.card;
      var pink = palette.pink;

      // 背景柔光
      var bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.55);
      bg.addColorStop(0, rgba(pink, 0.06 + 0.07 * alarm));
      bg.addColorStop(1, rgba(pink, 0));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 星点
      var starCount = narrow ? 34 : 56;
      for (var s = 0; s < starCount; s++) {
        var sx = seeded(s * 3.1 + 1) * w;
        var sy = seeded(s * 5.7 + 2) * h;
        var sr = 0.6 + seeded(s * 7.3 + 3) * 1.1;
        var tw = 0.35 + 0.35 * seeded(s * 2.2 + 9);
        if (!reduceMotion) tw *= 0.7 + 0.3 * Math.sin(time * 1.3 + s * 1.7);
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = rgba(inkSoft, 0.16 + 0.2 * tw);
        ctx.fill();
      }

      // 轨道环与刻度
      ctx.save();
      ctx.strokeStyle = palette['hair-strong'];
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R, R * sinP, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = palette.hair;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 0.62, R * 0.62 * sinP, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgba(inkSoft, 0.3);
      for (var tI = 0; tI < 36; tI++) {
        var ta = tI * Math.PI * 2 / 36;
        var tx1 = cx + Math.cos(ta) * R, ty1 = cy + Math.sin(ta) * R * sinP;
        var tx2 = cx + Math.cos(ta) * (R + (tI % 3 === 0 ? 7 : 4)), ty2 = cy + Math.sin(ta) * (R + (tI % 3 === 0 ? 7 : 4)) * sinP;
        ctx.beginPath();
        ctx.moveTo(tx1, ty1);
        ctx.lineTo(tx2, ty2);
        ctx.stroke();
      }
      ctx.restore();

      // 计算节点位置
      var projNodes = NODES.map(function (n, i) {
        var a = n.angle + yaw;
        var xw = R * Math.cos(a);
        var zw = R * Math.sin(a);
        var yw = n.lift * R;
        var yS = yw * cosP + zw * sinP;
        var zD = zw * cosP - yw * sinP;
        var persp = focal / Math.max(focal * 0.35, focal - zD);
        var sx2 = cx + xw * persp;
        var sy2 = cy + yS * persp;
        var depthF = clamp((zD + R) / (2 * R), 0, 1);
        return {
          node: n, i: i, sx: sx2, sy: sy2, z: zD, persp: persp, depthF: depthF,
          r: (narrow ? 5.2 : 6.4) * persp
        };
      });
      var center = { cx: cx, cy: cy, rc: rc, pink: pink };
      proj = { nodes: projNodes, cx: cx, cy: cy, rc: rc, w: w, h: h };

      // 连线（全部）
      projNodes.forEach(function (pn) {
        var alpha = (0.16 + 0.4 * pn.depthF) * (0.85 + 0.6 * alarm);
        ctx.strokeStyle = alarm > 0.02 ? rgba(mixHex(inkSoft, pink, alarm), alpha) : rgba(inkSoft, alpha * 0.5);
        ctx.lineWidth = 1 + 0.9 * alarm;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pn.sx, pn.sy);
        ctx.stroke();
      });

      // 点燃后的脉冲环
      if (alarm > 0.02 && !reduceMotion) {
        for (var pr = 0; pr < 2; pr++) {
          var ph = (time * 0.45 + pr * 0.5) % 1;
          var rr = rc + ph * R * 0.95;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rr, rr * sinP, 0, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(pink, (1 - ph) * 0.32 * alarm);
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // 连线上的粒子（点燃后）
      if (alarm > 0.02) {
        projNodes.forEach(function (pn, i) {
          for (var k = 0; k < 2; k++) {
            var ph = (time * 0.6 + i * 0.11 + k * 0.5) % 1;
            var edge = Math.min(1, ph * 7, (1 - ph) * 7);
            var px = lerp(cx, pn.sx, ph);
            var py = lerp(cy, pn.sy, ph);
            ctx.beginPath();
            ctx.arc(px, py, 2.1, 0, Math.PI * 2);
            ctx.fillStyle = rgba(pink, 0.85 * edge * alarm);
            ctx.fill();
          }
        });
      }

      function drawLabel(pn) {
        var n = pn.node;
        var col = palette[n.color];
        var isHover = hoverId === pn.i;
        var alpha = lerp(0.56, 1, pn.depthF);
        alpha = Math.max(alpha, isHover ? 1 : 0, 0.62 + 0.38 * alarm);
        var r = pn.r;
        // 光晕
        ctx.beginPath();
        ctx.arc(pn.sx, pn.sy, r * 2.7, 0, Math.PI * 2);
        ctx.fillStyle = rgba(col, 0.1 + 0.12 * pn.depthF + 0.12 * alarm + (isHover ? 0.1 : 0));
        ctx.fill();
        // 外圈
        ctx.beginPath();
        ctx.arc(pn.sx, pn.sy, r + 3.2, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(col, 0.35 + 0.35 * pn.depthF + 0.3 * alarm);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        // 核心
        ctx.beginPath();
        ctx.arc(pn.sx, pn.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = card;
        ctx.stroke();
        if (isHover || alarm > 0.5) {
          // 高亮光晕
          ctx.beginPath();
          ctx.arc(pn.sx, pn.sy, r * 1.9, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(col, 0.35 + 0.3 * alarm);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // 标签：沿径向朝外，并保证不超出画布
        var dx = pn.sx - cx, dy = pn.sy - cy;
        var len = Math.hypot(dx, dy) || 1;
        var ux = dx / len, uy = dy / len;
        var fs = narrow ? 10.5 : 12.5;
        ctx.font = font(fs, isHover ? 700 : 500);
        var tw = ctx.measureText(n.name).width;
        var gapLabel = r + (narrow ? 9 : 12);
        var lx = pn.sx + ux * gapLabel;
        var ly = pn.sy + uy * gapLabel;
        var align = ux > 0.3 ? 'left' : ux < -0.3 ? 'right' : 'center';
        if (align === 'left') {
          if (lx + tw > w - 6) { lx = w - 6 - tw; align = 'left'; }
          if (lx < 4) lx = 4;
        } else if (align === 'right') {
          if (lx - tw < 6) { lx = 6 + tw; }
          if (lx > w - 4) lx = w - 4;
        } else {
          lx = clamp(lx, tw / 2 + 6, w - tw / 2 - 6);
        }
        ly = clamp(ly, fs + 6, h - 6);
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        ctx.strokeStyle = card;
        ctx.globalAlpha = alpha;
        ctx.strokeText(n.name, lx, ly);
        ctx.fillStyle = ink;
        ctx.fillText(n.name, lx, ly);
        ctx.globalAlpha = 1;
      }

      // 后侧节点
      var ordered = projNodes.slice().sort(function (a, b) { return a.z - b.z; });
      var centerDrawn = false;
      function drawCenter() {
        if (centerDrawn) return;
        centerDrawn = true;
        var pulse = 1 + (reduceMotion ? 0 : Math.sin(time * 2.6) * (0.02 + 0.05 * alarm));
        var rr = rc * pulse;
        // 光晕
        var g = ctx.createRadialGradient(cx, cy, rr * 0.4, cx, cy, rr * 3.1);
        g.addColorStop(0, rgba(pink, 0.18 + 0.24 * alarm));
        g.addColorStop(1, rgba(pink, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rr * 3.1, 0, Math.PI * 2);
        ctx.fill();
        // 盘
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.fillStyle = palette['pink-soft'];
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = pink;
        ctx.stroke();
        // 文字
        ctx.fillStyle = palette.ink;
        ctx.font = font(narrow ? 10.5 : 12.5, 700);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('情急生乱', cx, cy + 0.5);
        if (hoverCenter) {
          ctx.beginPath();
          ctx.arc(cx, cy, rr + 6, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(pink, 0.4);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      ordered.forEach(function (pn) {
        if (pn.z < 0) drawLabel(pn);
      });
      drawCenter();
      ordered.forEach(function (pn) {
        if (pn.z >= 0) drawLabel(pn);
      });
    }

    function frame(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;
      time += dt;
      alarm += (alarmTarget - alarm) * Math.min(1, dt * 4.5);
      var speed = 0.085 * (1 + 1.6 * alarm);
      var idle = (ts - lastInteract) > 1600;
      if (!dragging && idle && !reduceMotion) {
        if (hoverId != null || hoverCenter) speed *= 0.3;
        yaw += speed * dt;
      }
      drawFrame(ts);
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduceMotion) return;
      running = true;
      lastTs = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
    }
    whenVisible(canvas, function (vis) {
      visible = vis;
      if (vis) {
        if (reduceMotion) drawFrame(0);
        else start();
      } else stop();
    }, 0.05);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (visible) start();
    });

    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        fit();
        if (reduceMotion || !running) drawFrame(0);
      }).observe(canvas);
    }
    window.addEventListener('resize', function () {
      fit();
      if (reduceMotion || !running) drawFrame(0);
    });
    redrawers.push(function () { if (reduceMotion || !running) drawFrame(0); });

    /* 交互 */
    function hitTest(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var x = clientX - rect.left, y = clientY - rect.top;
      for (var i = 0; i < proj.nodes.length; i++) {
        var pn = proj.nodes[i];
        if (Math.hypot(x - pn.sx, y - pn.sy) <= Math.max(16, pn.r + 9)) return { type: 'node', index: i };
      }
      if (Math.hypot(x - proj.cx, y - proj.cy) <= proj.rc + 5) return { type: 'center' };
      return null;
    }
    function setAlarm(next) {
      alarmTarget = next ? 1 : 0;
      if (reduceMotion) alarm = alarmTarget;
      if (toggleBtn) {
        toggleBtn.classList.toggle('is-on', next);
        toggleBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
        toggleBtn.textContent = next ? '深呼吸：冷静下来' : '点燃：情急生乱';
      }
      if (statusEl) {
        statusEl.textContent = next
          ? '九种本能被同时唤醒，分析能力下线——别急，先深呼吸，再决定。'
          : '慢慢转动：十个本能各守一方。点一颗星，回笔记看它那一章。';
      }
      lastInteract = performance.now();
      if (reduceMotion) drawFrame(0);
    }
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        setAlarm(alarmTarget !== 1);
      });
    }

    canvas.addEventListener('pointerdown', function (e) {
      pointerActive = true;
      pointerMoved = false;
      downX = e.clientX; downY = e.clientY;
      downYaw = yaw; downPitch = pitch;
      lastInteract = performance.now();
      if (e.pointerType !== 'touch') e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (pointerActive) {
        var dx = e.clientX - downX, dy = e.clientY - downY;
        if (!pointerMoved && Math.hypot(dx, dy) > 5) {
          pointerMoved = true;
          dragging = true;
          canvas.classList.add('is-dragging');
        }
        if (dragging) {
          yaw = downYaw + dx * 0.0075;
          pitch = clamp(downPitch + dy * 0.0035, 0.32, 1.12);
          lastInteract = performance.now();
          if (reduceMotion) drawFrame(0);
        }
        return;
      }
      if (e.target !== canvas) return;
      var hit = hitTest(e.clientX, e.clientY);
      var nextHover = hit && hit.type === 'node' ? hit.index : null;
      var nextCenter = !!(hit && hit.type === 'center');
      if (nextHover !== hoverId || nextCenter !== hoverCenter) {
        hoverId = nextHover;
        hoverCenter = nextCenter;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
        if (reduceMotion) drawFrame(0);
      }
    });
    function endPointer(e) {
      if (!pointerActive) return;
      var moved = pointerMoved;
      pointerActive = false;
      dragging = false;
      canvas.classList.remove('is-dragging');
      lastInteract = performance.now();
      if (!moved) {
        var hit = hitTest(e.clientX, e.clientY);
        if (hit && hit.type === 'node') {
          window.location.href = './factfulness.html#notes-ch' + NODES[hit.index].ch;
        } else if (hit && hit.type === 'center') {
          setAlarm(alarmTarget !== 1);
        }
      }
    }
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', function () {
      pointerActive = false;
      dragging = false;
      canvas.classList.remove('is-dragging');
    });
    canvas.addEventListener('pointerleave', function () {
      if (pointerActive) return;
      if (hoverId !== null || hoverCenter) {
        hoverId = null;
        hoverCenter = false;
        canvas.style.cursor = 'grab';
        if (reduceMotion) drawFrame(0);
      }
    });

    fit();
    if (reduceMotion) drawFrame(0);
  }

  /* ============================================================
     11 直觉体检：单题式答题 + 雷达画像
     ============================================================ */
  function initQuiz() {
    var box = document.getElementById('fv-quizbox');
    if (!box) return;
    var quizEl = document.getElementById('fv-quiz');
    var card = document.getElementById('fv-quiz-card');
    var prevBtn = document.getElementById('fv-quiz-prev');
    var counter = document.getElementById('fv-quiz-counter');
    var tagEl = document.getElementById('fv-quiz-tag');
    var progress = document.getElementById('fv-quiz-progress');
    var progressWrap = progress ? progress.parentNode : null;
    var hint = document.getElementById('fv-quiz-hint');
    var result = document.getElementById('fv-result');
    var resultList = document.getElementById('fv-result-list');
    var resultSum = document.getElementById('fv-result-sum');
    var resetBtn = document.getElementById('fv-quiz-reset');
    var radarCanvas = document.getElementById('fv-radar-canvas');

    var CHAPTERS = ['一分为二', '负面思维', '直线思维', '恐惧本能', '规模错觉', '以偏概全', '命中注定', '单一视角', '归咎他人', '情急生乱'];
    var CHAPTER_COLORS = ['blue', 'pink', 'teal', 'amber', 'blue', 'teal', 'amber', 'pink', 'teal', 'pink'];
    var QUIZ = [
      { ch: 0, q: '今天，世界上大多数人的生活处在哪种水平？', opts: ['极端贫困，勉强糊口', '中间水平：不穷也不富', '高收入，衣食无忧'], w: [2, 0, 1] },
      { ch: 1, q: '过去三十年，全球生活在极端贫困中的人口比例……', opts: ['上升了', '基本没变', '下降了'], w: [2, 1, 0] },
      { ch: 2, q: '预测未来八十年的世界人口，更靠谱的是哪条曲线？', opts: ['一直直线增长，越涨越多', '增长后逐渐放平', '立刻开始下降'], w: [2, 0, 1] },
      { ch: 3, q: '判断一件事危险不危险，书里的算法是……', opts: ['危险程度 × 发生的可能性', '新闻里出现的频率', '听起来吓人的程度'], w: [0, 2, 2] },
      { ch: 4, q: '看到一个吓人的大数字，第一步做什么？', opts: ['先记住它', '转发提醒大家', '找别的数字做对比或做除法'], w: [1, 2, 0] },
      { ch: 5, q: '发现同一类人里差别巨大，应该……', opts: ['把分类切得更小、更细', '认定例外不重要', '直接套用旧规则'], w: [0, 2, 1] },
      { ch: 6, q: '一种文化看起来几十年不变，更可能是……', opts: ['它真的不会变', '改变很缓慢，聚沙成塔', '这种事跟我无关'], w: [2, 0, 1] },
      { ch: 7, q: '你最擅长锤子，遇到新问题时……', opts: ['先试试别的工具，多角度分析', '见什么都是钉子', '只信数字'], w: [0, 2, 1] },
      { ch: 8, q: '坏事发生了，首先应该……', opts: ['找出该背锅的人', '接受没人刻意为之，找系统原因', '贴标签警告别人'], w: [2, 0, 1] },
      { ch: 9, q: '感觉必须马上做决定时……', opts: ['立即行动，越快越好', '深呼吸，先看基础数据', '照最吓人的预测行动'], w: [2, 0, 1] }
    ];
    var GRADES = ['警惕得住', '偶尔中招', '最容易骗到你'];

    var idx = 0;
    var answers = QUIZ.map(function () { return -1; });
    var advanceTimer = null;
    var radarValues = null;
    var radarProgress = 1;
    var radarAnim = null;
    var LET = ['A', 'B', 'C'];

    // 雷达画布
    function drawRadar(ctx, w, h) {
      if (!w || !h || !radarValues) return;
      var narrow = w < 400;
      var cx = w / 2, cy = h / 2;
      var R = Math.min(w / 2 - (narrow ? 42 : 52), h / 2 - (narrow ? 34 : 38));
      R = Math.max(60, R);
      var N = 10;
      function pt(i, r) {
        var ang = -Math.PI / 2 + i * Math.PI * 2 / N;
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
      }
      // 圆环
      [1, 0.75, 0.5, 0.25].forEach(function (k) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * k, 0, Math.PI * 2);
        ctx.strokeStyle = k === 1 ? palette['hair-strong'] : palette.hair;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      // 辐条
      for (var i = 0; i < N; i++) {
        var p = pt(i, R);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(p[0], p[1]);
        ctx.strokeStyle = palette.hair;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // 数据多边形
      var p = clamp(radarProgress, 0, 1);
      var pts = [];
      for (var j = 0; j < N; j++) {
        pts.push(pt(j, R * clamp(radarValues[j], 0, 1) * easeOutCubic(p)));
      }
      ctx.beginPath();
      for (var k2 = 0; k2 < N; k2++) {
        if (k2 === 0) ctx.moveTo(pts[k2][0], pts[k2][1]); else ctx.lineTo(pts[k2][0], pts[k2][1]);
      }
      ctx.closePath();
      ctx.fillStyle = rgba(palette.pink, 0.2);
      ctx.fill();
      ctx.strokeStyle = palette.pink;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      // 顶点
      for (var m = 0; m < N; m++) {
        if (clamp(radarValues[m], 0, 1) < 0.02) continue;
        ctx.beginPath();
        ctx.arc(pts[m][0], pts[m][1], 3.6, 0, Math.PI * 2);
        ctx.fillStyle = palette[CHAPTER_COLORS[m]];
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = palette.card;
        ctx.stroke();
      }
      // 标签
      ctx.font = font(narrow ? 10.5 : 11.5, 500);
      ctx.fillStyle = palette['ink-soft'];
      ctx.textBaseline = 'middle';
      for (var q = 0; q < N; q++) {
        var ang = -Math.PI / 2 + q * Math.PI * 2 / N;
        var lx = cx + Math.cos(ang) * (R + 15);
        var ly = cy + Math.sin(ang) * (R + 15);
        var align = Math.cos(ang) > 0.3 ? 'left' : Math.cos(ang) < -0.3 ? 'right' : 'center';
        var name = CHAPTERS[q];
        if (align === 'left') lx = Math.min(lx, w - 4 - ctx.measureText(name).width);
        if (align === 'right') lx = Math.max(lx, 4 + ctx.measureText(name).width);
        ctx.textAlign = align;
        ctx.fillText(name, lx, clamp(ly, 10, h - 10));
      }
    }
    var radarStage = null;
    if (radarCanvas && radarCanvas.getContext) {
      radarStage = createStage(radarCanvas, drawRadar);
    }

    function clearTimers() {
      if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
    }

    function render(focus) {
      clearTimers();
      var item = QUIZ[idx];
      counter.textContent = '第 ' + (idx + 1) + ' / ' + QUIZ.length + ' 题';
      tagEl.textContent = '对应本能 · ' + CHAPTERS[item.ch];
      var pct = ((idx + 1) / QUIZ.length) * 100;
      progress.style.width = pct + '%';
      if (progressWrap) progressWrap.setAttribute('aria-valuenow', String(idx + 1));
      prevBtn.hidden = idx === 0;
      hint.classList.remove('is-warn');
      hint.textContent = '凭第一感觉选，不用想太久';
      var optsHtml = item.opts.map(function (text, oi) {
        var checked = answers[idx] === oi;
        return '<label class="fv-opt' + (checked ? ' is-picked' : '') + '">' +
          '<input type="radio" name="fv-quiz-answer" value="' + oi + '"' + (checked ? ' checked' : '') + '>' +
          '<span class="fv-opt__key" aria-hidden="true">' + LET[oi] + '</span>' +
          '<span class="fv-opt__text">' + escapeHtml(text) + '</span></label>';
      }).join('');
      card.innerHTML = '<div class="fv-qcard" role="group" aria-labelledby="fv-quiz-q" tabindex="-1">' +
        '<p class="fv-qcard__q" id="fv-quiz-q">' + escapeHtml(item.q) + '</p>' +
        '<div class="fv-opts">' + optsHtml + '</div></div>';
      if (focus) {
        var node = card.querySelector('.fv-qcard');
        if (node && node.focus) {
          try { node.focus({ preventScroll: true }); } catch (err) { node.focus(); }
        }
      }
    }

    card.addEventListener('change', function (e) {
      var input = e.target;
      if (!input || input.name !== 'fv-quiz-answer') return;
      answers[idx] = Number(input.value);
      slice(card.querySelectorAll('.fv-opt')).forEach(function (lab) {
        var inp = lab.querySelector('input');
        lab.classList.toggle('is-picked', !!(inp && inp.checked));
      });
      clearTimers();
      advanceTimer = setTimeout(function () {
        if (idx < QUIZ.length - 1) {
          idx += 1;
          render(true);
        } else {
          showResult();
        }
      }, 340);
    });

    prevBtn.addEventListener('click', function () {
      if (idx <= 0) return;
      clearTimers();
      idx -= 1;
      render(true);
    });

    function showResult() {
      clearTimers();
      var values = QUIZ.map(function (item, i) {
        var picked = answers[i];
        var w = picked >= 0 ? item.w[picked] : 0;
        return w / 2;
      });
      radarValues = values;
      radarProgress = reduceMotion ? 1 : 0;
      // 列表
      resultList.innerHTML = QUIZ.map(function (item, i) {
        var picked = answers[i];
        var w = picked >= 0 ? item.w[picked] : 0;
        return '<li><span class="fv-grade fv-grade--' + w + '">' + GRADES[w] + '</span>' +
          '<a href="./factfulness.html#notes-ch' + (i + 1) + '">' + CHAPTERS[i] + '</a></li>';
      }).join('');
      // 总结
      var tops = [], mids = [];
      QUIZ.forEach(function (item, i) {
        var picked = answers[i];
        var w = picked >= 0 ? item.w[picked] : 0;
        if (w === 2) tops.push(CHAPTERS[i]);
        else if (w === 1) mids.push(CHAPTERS[i]);
      });
      if (tops.length) {
        resultSum.innerHTML = '最容易骗到你的：<b>' + tops.join('、') + '</b>。点回笔记，把那一章的对策再读一遍。';
      } else if (mids.length) {
        resultSum.innerHTML = '偶尔会中招：<b>' + mids.join('、') + '</b>；其他本能你警惕得住。';
      } else {
        resultSum.innerHTML = '<b>十个本能都没骗到你</b>——保持这种清醒。';
      }
      quizEl.hidden = true;
      result.hidden = false;
      // 雷达绘制
      if (radarStage) {
        radarStage.redraw();
        if (!reduceMotion) {
          var start = performance.now(), dur = 820;
          if (radarAnim) cancelAnimationFrame(radarAnim);
          (function step(now) {
            var k = Math.min(1, (now - start) / dur);
            radarProgress = easeOutCubic(k);
            radarStage.redraw();
            if (k < 1) radarAnim = requestAnimationFrame(step); else { radarAnim = null; radarProgress = 1; radarStage.redraw(); }
          })(performance.now());
        }
      }
    }

    resetBtn.addEventListener('click', function () {
      clearTimers();
      idx = 0;
      answers = QUIZ.map(function () { return -1; });
      radarValues = null;
      if (radarAnim) { cancelAnimationFrame(radarAnim); radarAnim = null; }
      result.hidden = true;
      quizEl.hidden = false;
      render(true);
    });

    render(false);
  }

  /* ============================================================
     启动
     ============================================================ */
  function boot() {
    readPalette();
    if (!('MutationObserver' in window)) return;
    var mo = new MutationObserver(function () {
      readPalette();
      redrawers.forEach(function (fn) {
        try { fn(); } catch (e) { /* 单张图失败不影响其他 */ }
      });
    });
    mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function startAll() {
    readPalette();
    boot();
    if (!document.createElement('canvas').getContext) return;
    [initGap, initLens, initCurves, initRisk, initTabs, initSort, initSand, initTools, initCause, initHub, initQuiz]
      .forEach(function (fn) {
        try { fn(); } catch (err) {
          if (window.console && window.console.error) window.console.error('[factfulness-visual]', err);
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAll);
  } else {
    startAll();
  }
})();
