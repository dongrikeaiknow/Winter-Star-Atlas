/* ==========================================================================
   冬日星图 · 认知地图「认知群岛」V2.15.0（issue #2）
   暖纸海图：高斯岛屿（每岛独立归一的水彩晕染 + 等高线）、3D 立体地形、
   峰名衬线标签 + 一级主题 → 二级标签分支 → 三级笔记 的「群岛索引」。
   自包含、无外部依赖、离线可用；不触碰宇宙图的分类树 / 配色 / 连通高亮。
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------ 基础工具 ------------------------------ */
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var attr = esc;

  function hexToRgb(str) {
    if (!str) return null;
    str = String(str).trim();
    var m = /^#([0-9a-fA-F]{3})$/.exec(str);
    if (m) { return [parseInt(m[1].charAt(0) + m[1].charAt(0), 16), parseInt(m[1].charAt(1) + m[1].charAt(1), 16), parseInt(m[1].charAt(2) + m[1].charAt(2), 16)]; }
    m = /^#([0-9a-fA-F]{6})$/.exec(str);
    if (m) { var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(str);
    if (m) return [clamp(Math.round(+m[1]), 0, 255), clamp(Math.round(+m[2]), 0, 255), clamp(Math.round(+m[3]), 0, 255)];
    return null;
  }
  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgbStr(rgb, a) {
    var r = clamp(Math.round(rgb[0]), 0, 255), g = clamp(Math.round(rgb[1]), 0, 255), b = clamp(Math.round(rgb[2]), 0, 255);
    return a == null ? 'rgb(' + r + ',' + g + ',' + b + ')' : 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function roundPath(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }
  function hash2(i, j) {
    var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  /* --------------------------- 主题与七岛色片 --------------------------- */
  var T_L = { bgStr: '#f8f2e6', bg: [248, 242, 230], ink: [43, 37, 30], textHalo: 'rgba(248,242,230,0.9)' };
  var T_D = { bgStr: '#1a1c21', bg: [26, 28, 33], ink: [236, 227, 212], textHalo: 'rgba(26,28,33,0.9)' };
  var PAL_L = [
    { ink: '#a24e38', dot: '#c9795f', wash: '#e09376', tint: '#f7e3d7' },
    { ink: '#3c6884', dot: '#6c95aa', wash: '#9cc0d0', tint: '#e4eef2' },
    { ink: '#906221', dot: '#cf9f52', wash: '#e8c27d', tint: '#f8eed8' },
    { ink: '#6b4f79', dot: '#9f84ad', wash: '#c3a9cd', tint: '#efe6f1' },
    { ink: '#376e5c', dot: '#6b9f8c', wash: '#9dcbb8', tint: '#e3f0ea' },
    { ink: '#a1526b', dot: '#cf8599', wash: '#e9afbe', tint: '#f8e8ed' },
    { ink: '#6d7027', dot: '#a5a457', wash: '#cfce8b', tint: '#f2f1de' }
  ];
  var PAL_D = [
    { ink: '#ecb69b', dot: '#ecb69b', wash: '#a06550', tint: '#a06550' },
    { ink: '#a4cddf', dot: '#a4cddf', wash: '#51788e', tint: '#51788e' },
    { ink: '#ecc58a', dot: '#ecc58a', wash: '#9c7240', tint: '#9c7240' },
    { ink: '#cbb1d7', dot: '#cbb1d7', wash: '#6d5a7c', tint: '#6d5a7c' },
    { ink: '#9bd4bf', dot: '#9bd4bf', wash: '#467f6e', tint: '#467f6e' },
    { ink: '#efb6c6', dot: '#efb6c6', wash: '#9c6073', tint: '#9c6073' },
    { ink: '#d6d490', dot: '#d6d490', wash: '#7a7a3e', tint: '#7a7a3e' }
  ];
  function palOf(i) { return (dark ? PAL_D : PAL_L)[((i % 7) + 7) % 7]; }
  function paperOf() { return dark ? T_D : T_L; }

  /* ------------------------------ 数据与场 ------------------------------ */
  var REF = null;
  try { if (typeof DATA !== 'undefined' && DATA) REF = DATA; } catch (e0) { REF = null; }
  if (!REF && window.__ATLAS_INDEX__) REF = window.__ATLAS_INDEX__;
  var MAP = REF && REF._map;
  var NODES = (REF && REF.nodes) || [];
  var PTS = (MAP && MAP.pts) || [];
  var CLU = (MAP && MAP.cluster) || [];
  var PEAKS = (MAP && MAP.peaks) || [];
  var NP = PEAKS.length;
  var NN = Math.min(PTS.length, NODES.length, CLU.length);
  var X = new Float32Array(NN), Y = new Float32Array(NN), TS = new Float32Array(NN), CLU16 = new Int16Array(NN);
  var i;
  for (i = 0; i < NN; i++) { X[i] = +PTS[i][0] || 0; Y[i] = +PTS[i][1] || 0; TS[i] = +NODES[i].ts || 0; CLU16[i] = +CLU[i] | 0; }

  var GW = 240, GH = 262, CELLX = 1 / GW, CELLY = 1.09 / GH;
  var SIG = (MAP && +MAP.sigma) || 0.027;
  var TMIN = Infinity, TMAX = -Infinity;
  for (i = 0; i < NN; i++) { if (TS[i] < TMIN) TMIN = TS[i]; if (TS[i] > TMAX) TMAX = TS[i]; }
  if (!isFinite(TMIN)) { TMIN = 0; TMAX = 0; }

  var CONTOUR_LEVELS = [0.035, 0.10, 0.20, 0.34, 0.50, 0.66, 0.80, 0.92];
  // 立体模式：按高度做「纸雕层叠」（等高纸片由低到高逐层叠起，每层上移一小段）
  var LIFT3 = 0.14;
  var LAYER_LEVELS = [0.03, 0.13, 0.25, 0.38, 0.52, 0.66, 0.80, 0.93];
  var KMIN = 0.55, KMAX = 5.0;

  var tCut = TMAX;
  var dark = false;
  var alive = new Uint8Array(NN);
  var aliveTotal = 0;
  var fields = [], fmaxs = new Float32Array(NP), FM = 0;
  var rasters = [], contours = null;
  var peakNotes = [], peakTotal = new Int16Array(NP), aliveCounts = new Int16Array(NP), branchCounts = new Int16Array(NP), peakHc = new Float32Array(NP);
  var branchData = [], noteBranchKey = new Array(NN);
  var noteH = new Float32Array(NN);
  var screenPts = new Float32Array(NN * 2);
  var peakScr = new Array(NP), labelRects = new Array(NP);

  var mode = '2d', activePeak = 0, activeBranch = null, selNode = -1, selPeakPanel = false;
  var showDots = true, showNames = true;
  var hover = null, autoScroll = false, focusKey = null;
  var explorerDirty = true, terrainDirty = true;

  var W = 0, Hpx = 0, dpr = 1;
  var fit2D = { base: 1, ox: 0, oy: 0, cx: 0.5, cy: 0.5 }, fit3D = { base: 1, ox: 0, oy: 0, cx: 0.5, cy: 0.3 };
  var cam2 = { x: 0.5, y: 0.5, k: 1 }, cam3 = { x: 0.5, y: 0.3, k: 1 };
  var camsInit = false;
  var FIT2 = { x0: 0, x1: 1, y0: 0, y1: 1.09 }, FIT3 = { x0: 0, x1: 1, y0: 0, y1: 1.09 };
  var paperCv = null, paperKey = '', layers = null;

  /* ------------------------------ DOM 句柄 ------------------------------ */
  var wrap = null, stage = null, cv = null, ctx = null, tip = null, panel = null, rng = null, playBtn = null, dateEl = null, statsEl = null;
  var themesEl = null, dossierEl = null, branchesEl = null, notesEl = null, branchHintEl = null;
  var indexEl = null, indexSumEl = null, branchTotalEl = null, branchSubEl = null, noteTotalEl = null, noteSubEl = null;
  var timeEl = null, tagsEl = null, bodyEl = null, linksEl = null, stale = null, liveEl = null;
  var b2d = null, b3d = null, bDots = null, bNames = null, bReset = null, bZoomIn = null, bZoomOut = null;
  var HAS_LS = false;
  var F_SERIF = '"Songti SC","STSong","Noto Serif SC","Source Han Serif SC","SimSun",serif';
  var F_SANS = '"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Hiragino Sans GB",sans-serif';
  var F_MONO = '"Cascadia Code","SFMono-Regular","Consolas","Liberation Mono",monospace';

  /* ------------------------------ 标签工具 ------------------------------ */
  function leafKey(n) {
    n = n || {};
    if (n.leaf != null && String(n.leaf).trim() !== '') return String(n.leaf).trim();
    var tags = n.tags || [];
    return tags.length ? String(tags[tags.length - 1]) : '未分类';
  }
  function segsOf(key) {
    var arr = String(key || '').replace(/／/g, '/').split('/');
    var out = [];
    for (var j = 0; j < arr.length; j++) { var s = arr[j].trim(); if (s) out.push(s); }
    return out;
  }
  function leafLabel(key) { var s = segsOf(key); return s.length ? s[s.length - 1] : '未分类'; }
  function leafTrail(key) {
    var s = segsOf(key);
    if (s.length <= 1) return '';
    return s.slice(0, -1).join(' › ');
  }
  function noteTitle(n) {
    n = n || {};
    var t = (n.title != null && String(n.title).trim() !== '') ? String(n.title).trim() : '';
    if (!t) { var txt = String(n.text || '').replace(/\s+/g, ' ').trim(); t = txt.slice(0, 26) || '（未命名笔记）'; }
    return t;
  }
  function fmtDot(ts) {
    var d = new Date((+ts) * 1000);
    if (isNaN(d.getTime())) return '—';
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '.' + (m < 10 ? '0' : '') + m + '.' + (day < 10 ? '0' : '') + day;
  }
  function extraBadge(k) {
    var n = NODES[k] || {}; var tags = n.tags || []; var key = leafKey(n); var ex = [];
    for (var j = 0; j < tags.length; j++) { if (String(tags[j]) !== key) ex.push(String(tags[j])); }
    if (!ex.length) return '';
    if (ex.length === 1) {
      var p = segsOf(ex[0]); var lab = p.length ? p[p.length - 1] : ex[0];
      return '<span class="cm-note-extra" title="' + attr('其他标签：' + ex[0]) + '">#' + esc(lab) + '</span>';
    }
    return '<span class="cm-note-extra" title="' + attr('另有 ' + ex.length + ' 个标签：' + ex.join('；')) + '">+' + ex.length + ' 标签</span>';
  }
  function setText(el, t) { if (el) el.textContent = t; }

  /* ------------------------------ 数学与场 ------------------------------ */
  function bilinear(F, wx, wy) {
    var fx = wx / CELLX - 0.5, fy = wy / CELLY - 0.5;
    if (fx < 0 || fy < 0 || fx > GW - 1 || fy > GH - 1) return 0;
    var ix = Math.floor(fx), iy = Math.floor(fy); var tx = fx - ix, ty = fy - iy;
    var ix1 = ix + 1 < GW ? ix + 1 : ix, iy1 = iy + 1 < GH ? iy + 1 : iy;
    var a = F[iy * GW + ix], b = F[iy * GW + ix1], c = F[iy1 * GW + ix], d = F[iy1 * GW + ix1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  }
  function stampIsland(F, cx, cy, T) {
    var R = 2.65 * SIG;
    var gx0 = Math.max(0, Math.floor((cx - R) / CELLX)), gx1 = Math.min(GW - 1, Math.ceil((cx + R) / CELLX));
    var gy0 = Math.max(0, Math.floor((cy - R) / CELLY)), gy1 = Math.min(GH - 1, Math.ceil((cy + R) / CELLY));
    var invS = 1 / SIG;
    for (var gy = gy0; gy <= gy1; gy++) {
      var dy = ((gy + 0.5) * CELLY - cy) * invS; var ey = Math.exp(-0.5 * dy * dy) * T;
      if (ey < 1e-4) continue;
      var row = gy * GW;
      for (var gx = gx0; gx <= gx1; gx++) {
        var dx = ((gx + 0.5) * CELLX - cx) * invS;
        var v = ey * Math.exp(-0.5 * dx * dx);
        if (v >= 1e-4) F[row + gx] += v;
      }
    }
  }
  function fieldBBox(p) {
    var F = fields[p], fmax = fmaxs[p]; if (!(fmax > 0)) return null;
    var thr = fmax * 0.006;
    var i0 = GW, i1 = -1, j0 = GH, j1 = -1;
    for (var j = 0; j < GH; j++) {
      var row = j * GW;
      for (var i2 = 0; i2 < GW; i2++) {
        if (F[row + i2] > thr) { if (i2 < i0) i0 = i2; if (i2 > i1) i1 = i2; if (j < j0) j0 = j; if (j > j1) j1 = j; }
      }
    }
    if (i1 < 0) return null;
    i0 = Math.max(0, i0 - 1); i1 = Math.min(GW - 1, i1 + 1); j0 = Math.max(0, j0 - 1); j1 = Math.min(GH - 1, j1 + 1);
    return { i0: i0, i1: i1, j0: j0, j1: j1 };
  }
  function heightAt(wx, wy) {
    if (FM <= 0) return 0;
    var v = 0;
    for (var p = 0; p < NP; p++) { if (aliveCounts[p] && fmaxs[p] > 0) v += bilinear(fields[p], wx, wy); }
    return Math.pow(clamp(v / FM, 0, 1), 0.85);
  }
  // 连续高度 → 所在“纸层”的高度值：圆珠与峰心在立体视角中贴着各自那一层纸面
  function layerLiftFor(h) {
    var out = LAYER_LEVELS[0];
    for (var l = 0; l < LAYER_LEVELS.length; l++) if (h >= LAYER_LEVELS[l]) out = LAYER_LEVELS[l];
    return out;
  }

  /* ------------------------------ 等高线 ------------------------------ */
  function isoPolylines(F, thr, bb) {
    var segs = [];
    function val(i2, j2) { return F[j2 * GW + i2] / thr; }
    for (var j = bb.j0; j < bb.j1; j++) {
      for (var i2 = bb.i0; i2 < bb.i1; i2++) {
        var a = val(i2, j), b = val(i2 + 1, j), c = val(i2 + 1, j + 1), d = val(i2, j + 1);
        var code = (a > 1 ? 1 : 0) | (b > 1 ? 2 : 0) | (c > 1 ? 4 : 0) | (d > 1 ? 8 : 0);
        if (code === 0 || code === 15) continue;
        var tx = clamp(a / (a - b), 0, 1), bx = clamp(c / (c - d), 0, 1), ly = clamp(a / (a - d), 0, 1), ry = clamp(b / (b - c), 0, 1);
        var top = [i2 + tx, j], bottom = [i2 + bx, j + 1], left = [i2, j + ly], right = [i2 + 1, j + ry];
        var pairs = null;
        switch (code) {
          case 1: case 14: pairs = [[left, top]]; break;
          case 2: case 13: pairs = [[top, right]]; break;
          case 3: case 12: pairs = [[left, right]]; break;
          case 4: case 11: pairs = [[right, bottom]]; break;
          case 6: case 9: pairs = [[top, bottom]]; break;
          case 7: case 8: pairs = [[left, bottom]]; break;
          case 5: pairs = [[left, top], [right, bottom]]; break;
          case 10: pairs = [[top, right], [left, bottom]]; break;
          default: pairs = null;
        }
        if (!pairs) continue;
        for (var k = 0; k < pairs.length; k++) segs.push([pairs[k][0][0], pairs[k][0][1], pairs[k][1][0], pairs[k][1][1]]);
      }
    }
    var E = segs.length; if (!E) return [];
    function keyOf(x, y) { return Math.round(x * 4096) + ',' + Math.round(y * 4096); }
    var adj = new Map();
    function add(k, e) { var arr = adj.get(k); if (!arr) { arr = []; adj.set(k, arr); } arr.push(e); }
    for (var e2 = 0; e2 < E; e2++) { var s = segs[e2]; add(keyOf(s[0], s[1]), e2); add(keyOf(s[2], s[3]), e2); }
    var used = new Uint8Array(E), lines = [];
    function walk(e3, flip) {
      used[e3] = 1; var t = segs[e3]; var p0, p1;
      if (!flip) { p0 = [t[0], t[1]]; p1 = [t[2], t[3]]; } else { p0 = [t[2], t[3]]; p1 = [t[0], t[1]]; }
      var pts = [p0[0], p0[1], p1[0], p1[1]]; var endKey = keyOf(p1[0], p1[1]);
      for (var guard = 0; guard < E + 2; guard++) {
        var cand = adj.get(endKey) || []; var nxt = -1;
        for (var q = 0; q < cand.length; q++) { if (!used[cand[q]]) { nxt = cand[q]; break; } }
        if (nxt < 0) break;
        used[nxt] = 1; var u = segs[nxt]; var ka = keyOf(u[0], u[1]), kb = keyOf(u[2], u[3]);
        if (ka === endKey) { pts.push(u[2], u[3]); endKey = kb; } else { pts.push(u[0], u[1]); endKey = ka; }
      }
      return pts;
    }
    adj.forEach(function (arr, k) {
      if (arr.length === 1) { var e4 = arr[0]; if (used[e4]) return; var s4 = segs[e4]; var flip = keyOf(s4[2], s4[3]) === k; lines.push(walk(e4, flip)); }
    });
    for (var e5 = 0; e5 < E; e5++) { if (!used[e5]) lines.push(walk(e5, false)); }
    var res = [];
    for (var l = 0; l < lines.length; l++) { var arr2 = lines[l]; if (arr2.length >= 4) { var f = new Float32Array(arr2.length); for (var m = 0; m < arr2.length; m++) f[m] = arr2[m]; res.push(f); } }
    return res;
  }
  function buildContours() {
    var out = [];
    for (var p = 0; p < NP; p++) {
      if (!aliveCounts[p] || fmaxs[p] <= 0) { out[p] = null; continue; }
      var bb = fieldBBox(p); if (!bb) { out[p] = null; continue; }
      var F = fields[p], lv = [];
      for (var l = 0; l < CONTOUR_LEVELS.length; l++) lv.push(isoPolylines(F, fmaxs[p] * CONTOUR_LEVELS[l], bb));
      out[p] = lv;
    }
    return out;
  }

  /* ------------------------------ 水彩晕染 ------------------------------ */
  function buildRasters() {
    var out = [];
    for (var p = 0; p < NP; p++) {
      if (!aliveCounts[p] || fmaxs[p] <= 0) { out[p] = null; continue; }
      var bb = fieldBBox(p); if (!bb) { out[p] = null; continue; }
      var pal = palOf(p); var wash = hexToRgb(pal.wash), deep = hexToRgb(pal.ink);
      var w = bb.i1 - bb.i0 + 1, h = bb.j1 - bb.j0 + 1;
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var cx = c.getContext('2d'); if (!cx) { out[p] = null; continue; }
      var img = cx.createImageData(w, h), data = img.data, F = fields[p], fmax = fmaxs[p];
      for (var j = bb.j0; j <= bb.j1; j++) {
        var rowOff = (j - bb.j0) * w;
        for (var i3 = bb.i0; i3 <= bb.i1; i3++) {
          var v = F[j * GW + i3] / fmax; if (v <= 1e-4) continue;
          var idx = (rowOff + (i3 - bb.i0)) * 4;
          var n1 = hash2(i3, j), n2 = hash2(i3 * 0.37 + 11.3, j * 0.53 + 3.1);
          var grain = (n1 - 0.5) * 1.15 + (n2 - 0.5) * 0.85;
          var hh = hash2(i3 * 1.31 + 7.7, j * 1.71 + 5.2);
          var tcol = Math.pow(Math.min(1, v), 0.82) * 0.64 + (hh - 0.5) * 0.09;
          var col = mixRgb(wash, deep, clamp(tcol, 0, 1));
          var aa = (dark ? 0.52 : 0.57) * Math.pow(Math.min(1, v * 1.08), 0.74) * (0.90 + 0.20 * n1);
          var coast = 1 - Math.min(1, Math.abs(v - 0.045) / 0.04);
          aa += (dark ? 0.11 : 0.15) * Math.max(0, coast) * (0.75 + 0.25 * grain);
          data[idx] = col[0]; data[idx + 1] = col[1]; data[idx + 2] = col[2];
          data[idx + 3] = Math.round(clamp(aa, 0, 1) * 255);
        }
      }
      cx.putImageData(img, 0, 0);
      out[p] = c;
    }
    return out;
  }

  /* ------------------------------ 拟合与投影 ------------------------------ */
  function computeFit() {
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (var k = 0; k < NN; k++) { if (X[k] < x0) x0 = X[k]; if (X[k] > x1) x1 = X[k]; if (Y[k] < y0) y0 = Y[k]; if (Y[k] > y1) y1 = Y[k]; }
    for (var p = 0; p < NP; p++) { var pk = PEAKS[p]; if (pk.x < x0) x0 = pk.x; if (pk.x > x1) x1 = pk.x; if (pk.y < y0) y0 = pk.y; if (pk.y > y1) y1 = pk.y; }
    if (!isFinite(x0)) { x0 = 0; x1 = 1; y0 = 0; y1 = 1.09; }
    FIT2.x0 = x0 - 0.09; FIT2.x1 = x1 + 0.09; FIT2.y0 = y0 - 0.105; FIT2.y1 = y1 + 0.06;
    // 立体视角与平面同一套横坐标，只在上方多留出层叠抬升的空间
    FIT3.x0 = FIT2.x0; FIT3.x1 = FIT2.x1; FIT3.y0 = FIT2.y0 - LIFT3; FIT3.y1 = FIT2.y1;
  }
  function computeLayout() {
    if (!W || !Hpx) return;
    var small = W < 560;
    var topPad = small ? 50 : 60, botPad = small ? 64 : 74, sidePad = small ? 14 : 28;
    var usableH = Math.max(120, Hpx - topPad - botPad), usableW = Math.max(120, W - sidePad * 2);
    var dx = FIT2.x1 - FIT2.x0, dy = FIT2.y1 - FIT2.y0;
    var b2 = Math.min(usableW / dx, usableH / dy);
    // ox/oy 是「视野锚点」的屏幕位置（与 projX/proj3 的 ox + (world - cam) * scale 约定一致）
    fit2D = { base: b2, ox: W / 2, oy: topPad + usableH / 2, cx: (FIT2.x0 + FIT2.x1) / 2, cy: (FIT2.y0 + FIT2.y1) / 2 };
    var du = FIT3.x1 - FIT3.x0, dv = FIT3.y1 - FIT3.y0;
    var b3 = Math.min(usableW / du, usableH / dv);
    fit3D = { base: b3, ox: W / 2, oy: topPad + usableH / 2, cx: (FIT3.x0 + FIT3.x1) / 2, cy: (FIT3.y0 + FIT3.y1) / 2 };
    if (!camsInit) { cam2 = { x: fit2D.cx, y: fit2D.cy, k: 1 }; cam3 = { x: fit3D.cx, y: fit3D.cy, k: 1 }; camsInit = true; }
    terrainDirty = true;
  }
  function curCam() { return mode === '3d' ? cam3 : cam2; }
  function activeBase() { return mode === '3d' ? fit3D.base : fit2D.base; }
  function activeOrigin() { return mode === '3d' ? { ox: fit3D.ox, oy: fit3D.oy } : { ox: fit2D.ox, oy: fit2D.oy }; }
  function activeK() { return mode === '3d' ? cam3.k : cam2.k; }
  function worldBounds() {
    if (mode === '3d') return { x0: FIT3.x0, x1: FIT3.x1, y0: FIT3.y0, y1: FIT3.y1 };
    return { x0: FIT2.x0, x1: FIT2.x1, y0: FIT2.y0 - 0.02, y1: FIT2.y1 + 0.02 };
  }
  function clampCam(C) { var Bn = worldBounds(); C.x = clamp(C.x, Bn.x0, Bn.x1); C.y = clamp(C.y, Bn.y0, Bn.y1); }
  function projX(wx) { return fit2D.ox + (wx - cam2.x) * fit2D.base * cam2.k; }
  function projY(wy) { return fit2D.oy + (wy - cam2.y) * fit2D.base * cam2.k; }
  function proj3(wx, wy, h) {
    var S = fit3D.base * cam3.k;
    return [fit3D.ox + (wx - cam3.x) * S, fit3D.oy + (wy - LIFT3 * h - cam3.y) * S];
  }
  function screenToWorld(px, py) {
    var C = curCam(), B = activeBase(), O = activeOrigin();
    return { x: C.x + (px - O.ox) / (B * C.k), y: C.y + (py - O.oy) / (B * C.k) };
  }

  /* ------------------------------ 计算 ------------------------------ */
  function computeFields() {
    var p, k, n;
    peakNotes = []; for (p = 0; p < NP; p++) peakNotes[p] = [];
    for (k = 0; k < NN; k++) { p = CLU16[k]; if (p >= 0 && p < NP) peakNotes[p].push(k); else CLU16[k] = -1; }
    for (p = 0; p < NP; p++) peakTotal[p] = peakNotes[p].length;
    aliveTotal = 0;
    for (k = 0; k < NN; k++) { alive[k] = (TS[k] <= tCut + 1e-6) ? 1 : 0; aliveTotal += alive[k]; }
    for (p = 0; p < NP; p++) aliveCounts[p] = 0;
    for (k = 0; k < NN; k++) { p = CLU16[k]; if (p >= 0 && alive[k]) aliveCounts[p]++; }

    // 二级分支：按最细叶子标签分组（只用真实数据）
    branchData = []; branchCounts.fill(0);
    for (p = 0; p < NP; p++) {
      var groups = new Map(), order = [];
      var list = peakNotes[p];
      for (var a = 0; a < list.length; a++) {
        n = list[a]; if (!alive[n]) continue;
        var key = noteBranchKey[n];
        var g = groups.get(key);
        if (!g) { g = { key: key, label: leafLabel(key), trail: leafTrail(key), notes: [] }; groups.set(key, g); order.push(g); }
        g.notes.push(n);
      }
      for (var b = 0; b < order.length; b++) order[b].notes.sort(function (x1, y1) { return TS[y1] - TS[x1] || x1 - y1; });
      branchCounts[p] = order.length; branchData.push(order);
    }

    // 密度场：每座岛独立归一（岛的大小不因笔记多少而被压扁）
    for (p = 0; p < NP; p++) {
      var F = fields[p]; if (!F) { F = new Float32Array(GW * GH); fields[p] = F; }
      F.fill(0); fmaxs[p] = 0;
      if (!aliveCounts[p]) continue;
      var notes = peakNotes[p];
      for (var c = 0; c < notes.length; c++) { k = notes[c]; if (alive[k]) stampIsland(F, X[k], Y[k], 1); }
      var mx = 0; for (var q = 0; q < F.length; q++) { if (F[q] > mx) mx = F[q]; }
      fmaxs[p] = mx;
    }
    FM = 0; for (p = 0; p < NP; p++) { if (fmaxs[p] > FM) FM = fmaxs[p]; }

    for (k = 0; k < NN; k++) noteH[k] = alive[k] ? layerLiftFor(heightAt(X[k], Y[k])) : 0;
    for (p = 0; p < NP; p++) peakHc[p] = aliveCounts[p] ? layerLiftFor(heightAt(+PEAKS[p].x || 0, +PEAKS[p].y || 0)) : 0;

    rasters = buildRasters(); contours = null; layers = null; terrainDirty = true;

    // 时间/选择一致性
    var list2 = branchData[activePeak] || [];
    if (!list2.length) activeBranch = null;
    else { var ok = false; for (var d = 0; d < list2.length; d++) { if (list2[d].key === activeBranch) { ok = true; break; } } if (!ok) activeBranch = list2[0].key; }
    if (selNode >= 0 && !alive[selNode]) {
      selNode = -1; if (selPeakPanel && activePeak >= 0 && aliveCounts[activePeak] > 0) showPeakPanel(activePeak); else { selPeakPanel = false; hideDetail(); }
    } else if (selPeakPanel && activePeak >= 0 && activePeak < NP) {
      showPeakPanel(activePeak);
    }
    explorerDirty = true;
  }

  /* ------------------------------ 海图纸底 ------------------------------ */
  function ensurePaper() {
    var key = dark ? 'd' : 'l';
    if (paperCv && paperKey === key && paperCv.width === Math.round(W * dpr) && paperCv.height === Math.round(Hpx * dpr)) return;
    if (!paperCv) paperCv = document.createElement('canvas');
    paperCv.width = Math.max(1, Math.round(W * dpr)); paperCv.height = Math.max(1, Math.round(Hpx * dpr));
    var c = paperCv.getContext('2d'); if (!c) return;
    var T = paperOf(), w = paperCv.width, h = paperCv.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = T.bgStr; c.fillRect(0, 0, w, h);
    // 细颗粒（一块可平铺的噪声砖，重复铺满）
    var tile = document.createElement('canvas'); tile.width = tile.height = 128;
    var tc = tile.getContext('2d');
    if (tc) {
      var id = tc.createImageData(128, 128), dd = id.data, seed = dark ? 911 : 317;
      for (var t = 0; t < 128 * 128; t++) {
        var r1 = Math.sin((t + 1) * 12.9898 + seed) * 43758.5453; r1 -= Math.floor(r1);
        var r2 = Math.sin((t + 1) * 78.233 + seed * 1.7) * 24634.6345; r2 -= Math.floor(r2);
        var o = t * 4;
        dd[o] = dd[o + 1] = dd[o + 2] = Math.round(128 + (r1 - 0.5) * 200);
        dd[o + 3] = Math.round((r1 * 0.55 + r2 * 0.45) * (dark ? 16 : 18));
      }
      tc.putImageData(id, 0, 0);
      var pat = c.createPattern(tile, 'repeat'); if (pat) { c.fillStyle = pat; c.fillRect(0, 0, w, h); }
    }
    // 纸纤维
    var rr = 24681357; function rnd() { rr = (rr * 1664525 + 1013904223) >>> 0; return rr / 4294967296; }
    c.save(); c.lineCap = 'round';
    for (var s = 0; s < 64; s++) {
      var x = rnd() * w, y = rnd() * h, len = (40 + rnd() * 170) * dpr, ang = (rnd() - 0.5) * 0.55;
      c.strokeStyle = dark ? 'rgba(255,236,208,' + (0.016 + rnd() * 0.02) + ')' : 'rgba(120,90,50,' + (0.022 + rnd() * 0.025) + ')';
      c.lineWidth = (0.5 + rnd() * 0.5) * dpr;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.5, y + ang * len * 0.35, x + len, y + ang * len * 0.7); c.stroke();
    }
    c.restore();
    // 轻微暗角
    var vg = c.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
    vg.addColorStop(0, dark ? 'rgba(0,0,0,0)' : 'rgba(120,86,44,0)');
    vg.addColorStop(1, dark ? 'rgba(0,0,0,0.22)' : 'rgba(120,86,44,0.11)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);
    paperKey = key;
  }

  /* ------------------------------ 3D 纸雕层叠地形 ------------------------------ */
  // 每座岛按等高线切成 8 层「纸片」：越高的层面积越小、向上抬得越多、颜色越深（暗色主题越亮），
  // 每层带柔和投影与边缘受光，叠出温润的立体纸雕感，替代原来的粗网格山体。
  function buildLayers() {
    var out = [], bgC = paperOf().bg;
    for (var p = 0; p < NP; p++) {
      if (!aliveCounts[p] || fmaxs[p] <= 0) { out[p] = null; continue; }
      var bb = fieldBBox(p); if (!bb) { out[p] = null; continue; }
      var F = fields[p], fmax = fmaxs[p], pal = palOf(p);
      var wash = hexToRgb(pal.wash), ink = hexToRgb(pal.ink);
      var w = bb.i1 - bb.i0 + 1, h = bb.j1 - bb.j0 + 1;
      var bot = dark ? mixRgb(wash, bgC, 0.14) : mixRgb(wash, [255, 252, 246], 0.16);
      var hiCol = dark ? [255, 240, 220] : [255, 251, 242];
      var layersP = [];
      for (var l = 0; l < LAYER_LEVELS.length; l++) {
        var lvl = LAYER_LEVELS[l];
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var cx = c.getContext('2d'); if (!cx) continue;
        var img = cx.createImageData(w, h), data = img.data;
        var topT = Math.pow(l / (LAYER_LEVELS.length - 1), 0.9);   // 0..1：由浅层到峰顶
        var baseCol = mixRgb(bot, ink, topT * (dark ? 0.86 : 0.80));
        var rimBand = dark ? 0.045 : 0.05;
        for (var j = bb.j0; j <= bb.j1; j++) {
          var ro = (j - bb.j0) * w;
          for (var i3 = bb.i0; i3 <= bb.i1; i3++) {
            var v = F[j * GW + i3] / fmax;
            var ex = v - lvl; if (ex <= -0.013) continue;
            var idx = (ro + (i3 - bb.i0)) * 4;
            var rim = 1 - clamp(ex / rimBand, 0, 1);
            var deep = clamp(ex / (1 - lvl + 1e-6), 0, 1);
            var col = mixRgb(baseCol, ink, deep * (dark ? 0.10 : 0.16));
            col = mixRgb(col, hiCol, rim * (dark ? 0.30 : 0.34));
            var grain = (hash2(i3 * 0.73 + 3.3, j * 0.91 + l * 2.1) - 0.5) * 0.05;
            data[idx] = clamp(col[0] * (1 + grain), 0, 255);
            data[idx + 1] = clamp(col[1] * (1 + grain), 0, 255);
            data[idx + 2] = clamp(col[2] * (1 + grain), 0, 255);
            data[idx + 3] = Math.round(clamp(ex / 0.024 + 0.5, 0, 1) * 255);
          }
        }
        cx.putImageData(img, 0, 0);
        layersP.push({ cv: c, lvl: lvl, w: w, h: h, bb: bb });
      }
      out[p] = layersP;
    }
    return out;
  }
  function drawLayers3D(ks) {
    if (!layers) return;
    var S = fit3D.base * cam3.k;
    var order = [];
    for (var p = 0; p < NP; p++) if (aliveCounts[p] && layers[p]) order.push(p);
    order.sort(function (a, b) { return aliveCounts[a] - aliveCounts[b]; });
    ctx.save(); ctx.imageSmoothingEnabled = true;
    for (var oi = 0; oi < order.length; oi++) {
      var pi = order[oi], L = layers[pi]; if (!L) continue;
      for (var l = 0; l < L.length; l++) {
        var ly = L[l];
        var dx = fit3D.ox + (ly.bb.i0 * CELLX - cam3.x) * S;
        var dy = fit3D.oy + (ly.bb.j0 * CELLY - LIFT3 * ly.lvl - cam3.y) * S;
        var dw = ly.w * CELLX * S, dh = ly.h * CELLY * S;
        ctx.save();
        if (l === 0) {
          ctx.shadowColor = dark ? 'rgba(0,0,0,0.50)' : 'rgba(78,52,26,0.24)';
          ctx.shadowBlur = Math.max(6, 14 * ks); ctx.shadowOffsetY = Math.max(2, 5 * ks);
        } else {
          ctx.shadowColor = dark ? 'rgba(0,0,0,0.42)' : 'rgba(70,46,22,0.22)';
          ctx.shadowBlur = Math.max(2.5, 5 * ks); ctx.shadowOffsetY = Math.max(1.2, 2.2 * ks);
        }
        ctx.drawImage(ly.cv, dx, dy, dw, dh);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /* ------------------------------ 2D 岛屿 ------------------------------ */
  function drawIslands2D(ks) {
    var S = fit2D.base * cam2.k;
    var p, j;
    // 岛心柔光
    for (p = 0; p < NP; p++) {
      if (!aliveCounts[p]) continue;
      var pk = PEAKS[p], pal = palOf(p), wash = hexToRgb(pal.wash);
      var bx = projX(+pk.x || 0), by = projY(+pk.y || 0);
      var R = Math.max(14, S * 0.15);
      var g = ctx.createRadialGradient(bx, by, 0, bx, by, R);
      g.addColorStop(0, rgbStr(wash, dark ? 0.18 : 0.20)); g.addColorStop(1, rgbStr(wash, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, R, 0, TAU); ctx.fill();
    }
    var order = [];
    for (p = 0; p < NP; p++) if (aliveCounts[p] && rasters[p]) order.push(p);
    order.sort(function (a, b) { return ((a === activePeak) ? 1 : 0) - ((b === activePeak) ? 1 : 0) || aliveCounts[a] - aliveCounts[b]; });
    // 水彩晕染（带纸面投影）
    for (j = 0; j < order.length; j++) {
      var pi = order[j], img = rasters[pi];
      var bbI = fieldBBox(pi); if (!img || !bbI) continue;
      var iw = bbI.i1 - bbI.i0 + 1, ih = bbI.j1 - bbI.j0 + 1;
      var dx = projX(bbI.i0 * CELLX), dy2 = projY(bbI.j0 * CELLY);
      var dw = iw * CELLX * S, dh = ih * CELLY * S;
      ctx.save();
      ctx.shadowColor = dark ? 'rgba(0,0,0,0.42)' : 'rgba(84,56,28,0.20)';
      ctx.shadowBlur = Math.max(4, 11 * ks); ctx.shadowOffsetY = Math.max(1.5, 3.6 * ks);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, dx, dy2, dw, dh);
      ctx.restore();
    }
    // 等高线
    if (!contours) contours = buildContours();
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (j = 0; j < order.length; j++) {
      var pj = order[j], cs = contours[pj]; if (!cs) continue;
      var palC = palOf(pj), rgb = hexToRgb(palC.ink), act = pj === activePeak;
      for (var li = 0; li < cs.length; li++) {
        var segs = cs[li]; if (!segs || !segs.length) continue;
        ctx.beginPath();
        for (var t = 0; t < segs.length; t++) {
          var sg = segs[t];
          for (var n = 0; n < sg.length; n += 4) {
            // 场采样点在网格中心 (i+0.5)·CELL，轮廓的网格坐标需平移半格
            ctx.moveTo(projX((sg[n] + 0.5) * CELLX), projY((sg[n + 1] + 0.5) * CELLY));
            ctx.lineTo(projX((sg[n + 2] + 0.5) * CELLX), projY((sg[n + 3] + 0.5) * CELLY));
          }
        }
        if (li === 0) { ctx.lineWidth = Math.max(0.9, 1.25 * ks); ctx.strokeStyle = rgbStr(rgb, act ? 0.55 : 0.42); }
        else { ctx.lineWidth = (li === 1 || li === 4) ? Math.max(0.8, 1.05 * ks) : 0.8; var a2 = 0.085 + 0.055 * li + (act ? 0.065 : 0); ctx.strokeStyle = rgbStr(rgb, dark ? a2 * 1.2 : a2); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ------------------------------ 笔记点 ------------------------------ */
  function drawNotes(ks) {
    var T = paperOf(), S = activeBase() * activeK();
    var rBase = clamp(S / 520, 0.72, 1.6);
    var k, k2;
    for (k = 0; k < NN; k++) {
      if (!alive[k]) continue;
      var qx, qy;
      if (mode === '3d') { var q = proj3(X[k], Y[k], noteH[k]); qx = q[0]; qy = q[1]; } else { qx = projX(X[k]); qy = projY(Y[k]); }
      screenPts[k * 2] = qx; screenPts[k * 2 + 1] = qy;
    }
    var normal = [], hi = [];
    for (k2 = 0; k2 < NN; k2++) {
      if (!alive[k2]) continue;
      var pi = CLU16[k2]; if (pi < 0 || pi >= NP) continue;
      var isSel = k2 === selNode, isHov = hover && hover.type === 'note' && hover.index === k2;
      if (!showDots && !isSel && !isHov) continue;
      var x = screenPts[k2 * 2], y = screenPts[k2 * 2 + 1];
      if (x < -30 || y < -30 || x > W + 30 || y > Hpx + 30) continue;
      var samePeak = pi === activePeak;
      var inBranch = samePeak && activeBranch && noteBranchKey[k2] === activeBranch;
      if (showDots && samePeak && activeBranch && !inBranch && !isSel && !isHov) {
        ctx.beginPath(); ctx.arc(x, y, 1.85 * rBase, 0, TAU); ctx.fillStyle = rgbStr(hexToRgb(palOf(pi).dot), dark ? 0.30 : 0.36); ctx.fill();
        continue;
      }
      var r = showDots ? (isSel ? 4.6 : (isHov ? 4.2 : (inBranch ? 3.4 : 3.05))) * rBase : (isSel ? 4.6 : 4.2) * rBase;
      if (isSel || isHov) hi.push([k2, x, y, r, isSel, pi]); else normal.push([k2, x, y, r, pi, samePeak ? 0.94 : 0.68]);
    }
    var i3, it;
    for (i3 = 0; i3 < normal.length; i3++) {
      it = normal[i3]; var palN = palOf(it[4]);
      ctx.beginPath(); ctx.arc(it[1], it[2], it[3], 0, TAU); ctx.fillStyle = rgbStr(hexToRgb(palN.dot), it[5]); ctx.fill();
      ctx.lineWidth = 1.15; ctx.strokeStyle = dark ? 'rgba(26,28,33,0.85)' : 'rgba(252,247,237,0.88)'; ctx.stroke();
    }
    for (i3 = 0; i3 < hi.length; i3++) {
      it = hi[i3]; var palS = palOf(it[5]), cS = hexToRgb(palS.dot); var sel = it[4];
      if (sel) {
        ctx.beginPath(); ctx.arc(it[1], it[2], it[3] + 5.6 * rBase, 0, TAU); ctx.fillStyle = rgbStr(cS, dark ? 0.18 : 0.15); ctx.fill();
        ctx.beginPath(); ctx.arc(it[1], it[2], it[3] + 3.8 * rBase, 0, TAU); ctx.strokeStyle = rgbStr(cS, 0.72); ctx.lineWidth = 1.3; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(it[1], it[2], it[3] + 4.2 * rBase, 0, TAU); ctx.strokeStyle = rgbStr(cS, 0.5); ctx.lineWidth = 1.1; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(it[1], it[2], it[3], 0, TAU); ctx.fillStyle = rgbStr(cS, 1); ctx.fill();
      ctx.lineWidth = 1.7; ctx.strokeStyle = T.textHalo; ctx.stroke();
    }
  }

  /* ------------------------------ 峰名标签 ------------------------------ */
  function drawPeaks(ks) {
    var T = paperOf();
    var compact = W < 560;
    var fs = clamp(Math.round((compact ? 15.5 : 18.5) * ks), 14, 27);
    var mfs = clamp(Math.round((compact ? 9.6 : 10.6) * ks), 9, 14);
    var p, oi;
    for (p = 0; p < NP; p++) { peakScr[p] = null; labelRects[p] = null; }
    for (p = 0; p < NP; p++) {
      if (!aliveCounts[p]) continue;
      var pk = PEAKS[p], ax, ay;
      if (mode === '3d') { var q = proj3(+pk.x || 0, +pk.y || 0, peakHc[p]); ax = q[0]; ay = q[1]; }
      else { ax = projX(+pk.x || 0); ay = projY(+pk.y || 0); }
      peakScr[p] = { x: ax, y: ay };
    }
    var order = [];
    for (p = 0; p < NP; p++) if (aliveCounts[p]) order.push(p);
    order.sort(function (a, b) { return ((a === activePeak) ? 1 : 0) - ((b === activePeak) ? 1 : 0) || aliveCounts[a] - aliveCounts[b]; });
    for (oi = 0; oi < order.length; oi++) {
      var pi = order[oi], pal = palOf(pi), an = peakScr[pi]; if (!an) continue;
      var px = an.x, ay = an.y;
      var name = String(PEAKS[pi].name || '');
      var nAlive = aliveCounts[pi], brN = branchCounts[pi] || 0;
      var isAct = pi === activePeak, isHov = hover && hover.type === 'peak' && hover.index === pi;
      var showBr = isAct || isHov;
      var meta = nAlive + ' 条笔记' + (showBr && brN > 0 ? ' · ' + brN + ' 条分支' : '');
      var inkRgb = hexToRgb(pal.ink);
      var fillCol = mixRgb(inkRgb, dark ? [255, 242, 222] : [39, 28, 21], dark ? 0.20 : 0.40);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (HAS_LS) ctx.letterSpacing = (fs * 0.06).toFixed(2) + 'px';
      ctx.font = '600 ' + fs + 'px ' + F_SERIF;
      var nm = ctx.measureText(name), nw = nm.width, ls = HAS_LS ? fs * 0.06 : 0;
      if (HAS_LS) ctx.letterSpacing = (mfs * 0.10).toFixed(2) + 'px';
      ctx.font = '500 ' + mfs + 'px ' + F_MONO + ', ' + F_SANS;
      var mm = ctx.measureText(meta), mw = mm.width, mls = HAS_LS ? mfs * 0.10 : 0;
      if (HAS_LS) ctx.letterSpacing = '0px';
      // 统一的“题签胶囊”：名称 + 条数/分支两行同置于暖纸底上，避免文字与点迹互相打架
      var padX = compact ? 10 : 12, padT = compact ? 6.5 : 8, padB = compact ? 6 : 7.5, gap = compact ? 2 : 3.5;
      var dr = clamp(fs * 0.145, 2.1, 3.6), dotArea = dr * 2 + fs * 0.22;
      var boxW = Math.max(nw - ls, mw - mls) + dotArea + padX * 2;
      var metaBase = ay - (compact ? 12 : 15) * ks - padB;
      var nameBase = metaBase - mfs - gap;
      var boxTop = nameBase - fs * 0.92 - padT;
      var boxX = px - boxW / 2, boxH = (metaBase + padB) - boxTop, rad = compact ? 10 : 12;
      labelRects[pi] = { x: boxX, y: boxTop, w: boxW, h: boxH };

      // 胶囊底：暖纸 + 岛色淡染 + 轻投影；选中/悬停时染色加深、描边变重
      var paperRgb = dark ? [36, 33, 30] : [253, 249, 241];
      var bgRgb = (isAct || isHov)
        ? mixRgb(paperRgb, hexToRgb(isAct ? pal.tint : pal.wash), dark ? (isAct ? 0.44 : 0.32) : (isAct ? 0.50 : 0.34))
        : mixRgb(paperRgb, hexToRgb(pal.tint), dark ? 0.16 : 0.26);
      var bgA = (isAct || isHov) ? 0.97 : (dark ? 0.88 : 0.90);
      var bdRgb = mixRgb(inkRgb, dark ? [255, 242, 222] : [60, 44, 32], dark ? 0.25 : 0.38);
      ctx.save();
      roundPath(ctx, boxX, boxTop, boxW, boxH, rad);
      ctx.shadowColor = dark ? 'rgba(0,0,0,0.42)' : 'rgba(64,42,22,0.16)';
      ctx.shadowBlur = ((isAct || isHov) ? 13 : 9) * ks; ctx.shadowOffsetY = 3 * ks;
      ctx.fillStyle = rgbStr(bgRgb, bgA); ctx.fill();
      ctx.restore();
      roundPath(ctx, boxX, boxTop, boxW, boxH, rad);
      ctx.strokeStyle = rgbStr(bdRgb, isAct ? 0.62 : (isHov ? 0.5 : (dark ? 0.36 : 0.26))); ctx.lineWidth = isAct ? 1.3 : 1; ctx.stroke();

      // 引线：胶囊底 → 峰心
      ctx.strokeStyle = rgbStr(bdRgb, isAct ? 0.62 : 0.44); ctx.lineWidth = 1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, boxTop + boxH); ctx.lineTo(px, ay - 4); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, ay, Math.max(3.4, 3.9 * ks), 0, TAU); ctx.fillStyle = dark ? 'rgba(26,28,33,0.92)' : 'rgba(253,249,241,0.95)'; ctx.fill();
      ctx.beginPath(); ctx.arc(px, ay, Math.max(2.0, 2.4 * ks), 0, TAU); ctx.fillStyle = rgbStr(inkRgb, 1); ctx.fill();

      // 名称前的小岛色圆珠
      var dotX = boxX + padX + dr, nameX = dotX + dr + fs * 0.22, metaX = boxX + padX + dotArea;
      ctx.beginPath(); ctx.arc(dotX, nameBase - fs * 0.34, dr, 0, TAU); ctx.fillStyle = rgbStr(inkRgb, isAct ? 1 : 0.88); ctx.fill();

      // 峰名
      ctx.font = '600 ' + fs + 'px ' + F_SERIF;
      if (HAS_LS) ctx.letterSpacing = (fs * 0.06).toFixed(2) + 'px';
      ctx.fillStyle = rgbStr(fillCol, isAct ? 1 : 0.95); ctx.fillText(name, nameX, nameBase);
      // 条数 / 分支
      ctx.font = '500 ' + mfs + 'px ' + F_MONO + ', ' + F_SANS;
      if (HAS_LS) ctx.letterSpacing = (mfs * 0.10).toFixed(2) + 'px';
      ctx.fillStyle = rgbStr(fillCol, isAct ? 0.88 : 0.74); ctx.fillText(meta, metaX, metaBase);
      if (HAS_LS) ctx.letterSpacing = '0px';
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  /* ------------------------------ 总绘制 ------------------------------ */
  function draw() {
    if (!ctx || !W || !Hpx) return;
    var ks = clamp(activeBase() * activeK() / 500, 0.8, 1.7);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    ensurePaper();
    if (paperCv) ctx.drawImage(paperCv, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === '3d') {
      if (terrainDirty || !layers) { layers = buildLayers(); terrainDirty = false; }
      drawLayers3D(ks);
    } else {
      drawIslands2D(ks);
    }
    drawNotes(ks);
    if (showNames) drawPeaks(ks); else { for (var p = 0; p < NP; p++) { peakScr[p] = null; labelRects[p] = null; } }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------ 提示框 ------------------------------ */
  function tipHTML(hit) {
    if (hit.type === 'note') {
      var k = hit.index, n = NODES[k] || {}, pi = CLU16[k], key = noteBranchKey[k];
      var extra = (n.tags && n.tags.length > 1) ? ' <span class="cm-tip-sep">·</span> 另有 ' + (n.tags.length - 1) + ' 个标签' : '';
      return '<div class="cm-tip-kicker">三级 · 笔记</div><div class="cm-tip-title">' + esc(noteTitle(n)) + '</div>' +
        '<div class="cm-tip-meta">' + fmtDot(TS[k]) + ' · 「' + esc(PEAKS[pi] ? PEAKS[pi].name : '') + '」/ ' + esc(leafLabel(key)) + '</div>' +
        '<div class="cm-tip-kws"><span class="cm-kw">' + esc(leafLabel(key)) + '</span>' + extra + '</div>';
    }
    var pk = PEAKS[hit.index] || {};
    var kws = (pk.kw || []).slice(0, 4).map(function (w) { return '<span class="cm-kw">' + esc(w) + '</span>'; }).join('');
    return '<div class="cm-tip-kicker">一级 · 主题山峰</div><div class="cm-tip-title">' + esc(pk.name || '') + '</div>' +
      '<div class="cm-tip-meta">' + (aliveCounts[hit.index] || 0) + ' 条笔记 · ' + (branchCounts[hit.index] || 0) + ' 条标签分支 <span class="cm-tip-sep">·</span> 点击打开档案</div>' +
      (kws ? '<div class="cm-tip-kws">' + kws + '</div>' : '');
  }
  function showTip(hit, px, py) {
    if (!tip) return;
    tip.innerHTML = tipHTML(hit);
    tip.classList.remove('hidden'); tip.setAttribute('aria-hidden', 'false');
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = px + 18, y = py - th - 16;
    if (x + tw > W - 8) x = px - tw - 16;
    if (x < 8) x = 8;
    if (y < 8) y = py + 20;
    if (y + th > Hpx - 8) y = Hpx - th - 8;
    tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
  }
  function hideTip() { if (tip) { tip.classList.add('hidden'); tip.setAttribute('aria-hidden', 'true'); } }

  /* ------------------------------ 命中测试 ------------------------------ */
  function hitTest(px, py) {
    var k, p;
    if (mode === '2d') {
      var S = fit2D.base * cam2.k;
      var wx = cam2.x + (px - fit2D.ox) / S, wy = cam2.y + (py - fit2D.oy) / S;
      if (wx >= 0 && wx <= 1 && wy >= 0 && wy <= GH * CELLY + 0.02 && FM > 0) {
        var bestP = -1, bestV = 0;
        for (p = 0; p < NP; p++) {
          if (!aliveCounts[p] || fmaxs[p] <= 0) continue;
          var v = bilinear(fields[p], wx, wy) / FM;
          if (v > 0.035 && v > bestV) { bestV = v; bestP = p; }
        }
        if (bestP >= 0) {
          // 岛内若有笔记点则优先笔记；峰名胶囊优先；其次峰锚点；最后岛体
          var noteHit = noteHitAt(px, py); if (noteHit >= 0) return { type: 'note', index: noteHit };
          var labHit = labelHitAt(px, py); if (labHit >= 0) return { type: 'peak', index: labHit };
          return { type: 'peak', index: bestP };
        }
      }
    }
    var nh = noteHitAt(px, py); if (nh >= 0) return { type: 'note', index: nh };
    var lh = labelHitAt(px, py); if (lh >= 0) return { type: 'peak', index: lh };
    if (mode === '3d') {
      // 3D：峰锚点（即使峰名已隐藏也保留小锚点命中）
      var S3 = fit3D.base * cam3.k, best = -1, bd = 1e9;
      for (p = 0; p < NP; p++) {
        if (!aliveCounts[p]) continue;
        var q = proj3(+PEAKS[p].x || 0, +PEAKS[p].y || 0, peakHc[p]);
        var d = Math.hypot(q[0] - px, q[1] - py); if (d < 18 && d < bd) { bd = d; best = p; }
      }
      if (best >= 0) return { type: 'peak', index: best };
      // 3D：点中某层纸片 → 视为点击该岛（自顶层向下找，取相对高度最大的一座）
      var wx3 = cam3.x + (px - fit3D.ox) / S3, vy3 = cam3.y + (py - fit3D.oy) / S3;
      var bodyP = -1, bodyV = 0;
      for (p = 0; p < NP; p++) {
        if (!aliveCounts[p] || fmaxs[p] <= 0) continue;
        var Fp = fields[p], fm = fmaxs[p];
        for (var li = LAYER_LEVELS.length - 1; li >= 0; li--) {
          var lv = LAYER_LEVELS[li], wy3 = vy3 + LIFT3 * lv;
          var fv3 = bilinear(Fp, wx3, wy3) / fm;
          if (fv3 >= lv - 0.004) { if (fv3 > bodyV) { bodyV = fv3; bodyP = p; } break; }
        }
      }
      if (bodyP >= 0) return { type: 'peak', index: bodyP };
    }
    return null;
  }
  function noteHitAt(px, py) {
    var S = activeBase() * activeK();
    var thr = Math.max(8.5, 10.5 * (S / 520));
    var best = -1, bd = 1e9;
    if (!showDots) thr = 7.5;
    for (var k = 0; k < NN; k++) {
      if (!alive[k]) continue;
      var dx = screenPts[k * 2] - px, dy = screenPts[k * 2 + 1] - py, d = dx * dx + dy * dy;
      if (d <= thr * thr && d < bd) { bd = d; best = k; }
    }
    return best;
  }
  function labelHitAt(px, py) {
    var p, best = -1, bd = 1e9;
    for (p = 0; p < NP; p++) {
      if (!aliveCounts[p]) continue;
      var r = labelRects[p]; if (!r) continue;
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        var d = Math.hypot(px - (r.x + r.w / 2), py - (r.y + r.h / 2)); if (d < bd) { bd = d; best = p; }
      }
    }
    if (best >= 0) return best;
    // 峰锚点
    for (p = 0; p < NP; p++) {
      var a = peakScr[p]; if (!a || !aliveCounts[p]) continue;
      var da = Math.hypot(a.x - px, a.y - py), R = Math.max(11, 12 * (activeBase() * activeK() / 520));
      if (da <= R && da < bd) { bd = da; best = p; }
    }
    return best;
  }

  /* ------------------------------ 悬停 ------------------------------ */
  function hoverAt(px, py) {
    var hit = hitTest(px, py);
    var changed = (!hover && hit) || (hover && !hit) || (hover && hit && (hover.type !== hit.type || hover.index !== hit.index));
    hover = hit;
    if (hit) {
      if (cv) cv.classList.add('is-point');
      if (changed) wake();
      showTip(hit, px, py);
    } else {
      if (cv) cv.classList.remove('is-point');
      hideTip();
      if (changed) wake();
    }
  }

  /* ------------------------------ 渲染循环 ------------------------------ */
  var raf = 0;
  function frame() {
    raf = 0;
    if (!ctx || !W || !Hpx) return;
    draw();
    if (explorerDirty) { explorerDirty = false; var fk = focusKey; focusKey = null; renderIndex(fk); updateChrome(); }
  }
  function wake(fk) {
    if (fk) focusKey = fk;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function updateChrome() {
    setText(statsEl, (tCut >= TMAX - 1e-6) ? (NP + ' 座山峰 · ' + NN + ' 条笔记') : (aliveTotal + ' / ' + NN + ' 条笔记 · ' + fmtDot(tCut)));
    var rv = (TMAX > TMIN) ? Math.round(clamp((tCut - TMIN) / (TMAX - TMIN), 0, 1) * 1000) : 1000;
    if (rng && document.activeElement !== rng) rng.value = rv;
    if (rng) rng.style.setProperty('--fill', clamp(rv / 10, 0, 100) + '%');
    setText(dateEl, fmtDot(tCut));
    if (dateEl) dateEl.title = '时间河截至 ' + fmtDot(tCut);
  }
  function announce(msg) { if (liveEl) liveEl.textContent = msg; }

  /* ------------------------------ 群岛索引 ------------------------------ */
  function renderDossier(pi) {
    if (!dossierEl) return;
    var pk = PEAKS[pi]; if (!pk) { dossierEl.innerHTML = ''; return; }
    var kws = (pk.kw || []).slice(0, 6).map(function (w) { return '<span class="cm-kw">' + esc(w) + '</span>'; }).join('');
    var pathHtml = esc(pk.full || '').replace(/\s*\/\s*/g, '<i>›</i>');
    dossierEl.innerHTML =
      '<p class="cm-dossier-kicker">山谷档案 · ' + (pi < 9 ? '0' : '') + (pi + 1) + '</p>' +
      (kws ? '<div class="cm-dossier-kws">' + kws + '</div>' : '') +
      (pathHtml ? '<p class="cm-dossier-path">' + pathHtml + '</p>' : '');
  }
  function scrollActiveChips() {
    if (!themesEl) return;
    [themesEl, branchesEl].forEach(function (row) {
      if (!row || row.scrollWidth <= row.clientWidth + 2) return;
      var act = row.querySelector('[aria-pressed="true"]'); if (!act) return;
      var rr = row.getBoundingClientRect(), ar = act.getBoundingClientRect();
      if (ar.left < rr.left + 4 || ar.right > rr.right - 4) row.scrollLeft += (ar.left - rr.left) - 14;
    });
  }
  function renderIndex(fk) {
    if (!indexEl) return;
    var pi = activePeak, pk = PEAKS[pi]; if (!pk) return;
    indexEl.setAttribute('data-island', String(pi));
    var p, b, n2;
    var totalBr = 0; for (p = 0; p < NP; p++) totalBr += (branchCounts[p] || 0);
    // 一级
    var h1 = '';
    for (p = 0; p < NP; p++) {
      var na = aliveCounts[p] || 0, brc = branchCounts[p] || 0;
      h1 += '<button type="button" class="cm-theme' + (na ? '' : ' is-zero') + '" data-fk="l1-' + p + '" data-pi="' + p + '" data-island="' + p + '" aria-pressed="' + (p === pi) + '" aria-controls="cmBranches cmNotes" aria-label="' + attr('一级主题「' + PEAKS[p].name + '」，' + na + ' 条笔记，' + brc + ' 条标签分支；点击展开') + '" title="' + attr('一级主题 · ' + PEAKS[p].name + ' · ' + na + ' 条笔记 · ' + brc + ' 条分支') + '">' +
        '<span class="cm-theme-dot" aria-hidden="true"></span><span class="cm-theme-name">' + esc(PEAKS[p].name) + '</span><span class="cm-theme-count" aria-hidden="true">' + na + '</span></button>';
    }
    if (themesEl) themesEl.innerHTML = h1;

    renderDossier(pi);
    setText(indexSumEl, (tCut >= TMAX - 1e-6) ? (NP + ' 座山峰 · ' + NN + ' 条笔记 · ' + totalBr + ' 条标签分支') : ('时间河 ' + fmtDot(tCut) + ' · ' + aliveTotal + ' / ' + NN + ' 条笔记已抵岸'));

    // 二级
    var branches = branchData[pi] || [];
    var bi = -1;
    for (b = 0; b < branches.length; b++) { if (branches[b].key === activeBranch) { bi = b; break; } }
    if (branches.length && bi < 0) { bi = 0; activeBranch = branches[0].key; }
    setText(branchTotalEl, branches.length ? (branches.length + ' 条分支') : '—');
    setText(branchSubEl, branches.length > 0 ? '按叶子标签归类分组；点一条看它的三级笔记' : '这座山峰尚未出现');
    if (!branches.length) {
      if (branchesEl) branchesEl.innerHTML = '<div class="cm-empty"><span class="cm-empty-mark" aria-hidden="true">…</span>这座山峰仍在时间河的下游<small>把时间河向右拖一拖，或先看看别的山峰。</small></div>';
      if (branchHintEl) branchHintEl.style.display = 'none';
      if (notesEl) notesEl.innerHTML = '<div class="cm-empty"><span class="cm-empty-mark" aria-hidden="true">…</span>此刻还没有笔记抵岸<small>时间河漫到这里时，二级分支与三级笔记会一起浮现。</small></div>';
      setText(noteTotalEl, '—'); setText(noteSubEl, '等待时间河漫到这里');
      if (fk) restoreFocus(fk);
      return;
    }
    var h2 = '';
    for (b = 0; b < branches.length; b++) {
      var br = branches[b];
      h2 += '<button type="button" class="cm-branch" data-fk="l2-' + b + '" data-bi="' + b + '" data-island="' + pi + '" aria-pressed="' + (b === bi) + '" aria-controls="cmNotes" aria-label="' + attr('二级标签分支「' + br.label + '」，路径 ' + (br.trail || '顶层标签') + '，' + br.notes.length + ' 条笔记；点击查看') + '" title="' + attr('二级标签分支 · ' + br.label + (br.trail ? ' · ' + br.trail : '') + ' · ' + br.notes.length + ' 条笔记') + '">' +
        '<span class="cm-branch-mark" aria-hidden="true"></span>' +
        '<span class="cm-branch-body"><span class="cm-branch-label">' + esc(br.label) + '</span><span class="cm-branch-trail">' + esc(br.trail || '顶层标签') + '</span></span>' +
        '<span class="cm-branch-count" aria-hidden="true">' + br.notes.length + '</span></button>';
    }
    if (branchesEl) branchesEl.innerHTML = h2;
    if (branchHintEl) {
      if (branches.length === 1) {
        branchHintEl.innerHTML = '这一峰的 ' + (aliveCounts[pi] || 0) + ' 条笔记同属一枚叶子标签，汇成一条分支；展开后即是三级笔记。';
        branchHintEl.style.display = '';
      } else { branchHintEl.innerHTML = ''; branchHintEl.style.display = 'none'; }
    }
    // 三级
    var ab = branches[bi], notes = ab ? ab.notes : [];
    setText(noteTotalEl, notes.length + ' 条笔记');
    setText(noteSubEl, ab ? ('二级「' + ab.label + '」· 按时间从新到旧') : '—');
    var h3 = '';
    for (n2 = 0; n2 < notes.length; n2++) {
      var k = notes[n2], n = NODES[k] || {}, title = noteTitle(n);
      h3 += '<button type="button" class="cm-note' + (k === selNode ? ' is-sel' : '') + '" data-fk="l3-' + k + '" data-k="' + k + '" data-island="' + pi + '" aria-pressed="' + (k === selNode) + '" aria-label="' + attr('三级笔记「' + title + '」，' + fmtDot(TS[k]) + '；点击打开正文') + '" title="' + attr('三级笔记 · ' + title + ' · 点击打开详情') + '">' +
        '<span class="cm-note-top"><span class="cm-note-date">' + fmtDot(TS[k]) + '</span>' + extraBadge(k) + '<span class="cm-note-go" aria-hidden="true">↗</span></span>' +
        '<span class="cm-note-title">' + esc(title) + '</span></button>';
    }
    if (notesEl) notesEl.innerHTML = h3;
    if (fk) restoreFocus(fk);
    if (autoScroll) { autoScroll = false; scrollActiveChips(); }
  }
  function restoreFocus(fk) {
    var el = null;
    try { el = document.querySelector('#cmIndex [data-fk="' + fk + '"]'); } catch (e) { el = null; }
    if (el && document.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e2) { try { el.focus(); } catch (e3) { } } }
  }

  /* ------------------------------ 选择与详情 ------------------------------ */
  function hideDetail() { if (panel) panel.classList.add('hidden'); }
  function showPeakPanel(pi) {
    var pk = PEAKS[pi]; if (!pk || !panel) return;
    var arr = peakNotes[pi] || [], brs = branchData[pi] || [], total = peakTotal[pi] || 0;
    panel.setAttribute('data-island', String(pi));
    var range = arr.length ? (fmtDot(TS[arr[arr.length - 1]]) + ' — ' + fmtDot(TS[arr[0]])) : '尚未出现';
    if (timeEl) timeEl.innerHTML = '<span class="cm-md-kicker">一级 · 主题山峰</span><i class="fa-regular fa-clock" aria-hidden="true"></i><span>' + arr.length + ' / ' + total + ' 条笔记</span><span class="cm-md-dot" aria-hidden="true">·</span><span>' + range + '</span>';
    if (tagsEl) tagsEl.innerHTML = '<span class="cm-md-label">关键词</span>' + ((pk.kw || []).length ? (pk.kw || []).map(function (w) { return '<span class="cm-kw">' + esc(w) + '</span>'; }).join('') : '<span class="cm-tag">暂无关键词</span>');
    var pathHtml = esc(pk.full || '').replace(/\s*\/\s*/g, '<i class="cm-pk-sep" aria-hidden="true">›</i>');
    var desc;
    if (!arr.length) desc = '时间河还没有漫到这座山峰。把滑块向右拖一拖，等它从纸面上升起。';
    else if (brs.length <= 1) desc = '由 ' + total + ' 条内容相近的笔记聚成，时间河此刻已有 ' + arr.length + ' 条抵岸。它们的叶子标签相同，因此汇成 1 条二级分支。';
    else desc = '由 ' + total + ' 条内容相近的笔记聚成，时间河此刻已有 ' + arr.length + ' 条抵岸。沿不同的叶子标签，可以再分出 ' + brs.length + ' 条二级分支，每一条通向三级的具体笔记。';
    var h = '<p class="cm-note-kicker">PEAK DOSSIER</p><h3 class="cm-pk-title">' + esc(pk.name) + '</h3>' +
      (pathHtml ? '<p class="cm-pk-path">' + pathHtml + '</p>' : '') +
      '<p class="cm-pk-desc">' + esc(desc) + '</p>';
    if (brs.length) {
      h += '<div class="cm-pk-sub">二级 · 标签分支 <em>' + brs.length + '</em></div><div class="cm-pk-branches">';
      for (var i4 = 0; i4 < brs.length; i4++) {
        var b = brs[i4];
        h += '<button type="button" class="cm-pk-branch" data-cm-branch="' + attr(b.key) + '" aria-pressed="' + (b.key === activeBranch) + '" title="' + attr('查看二级分支「' + b.label + '」的笔记') + '"><span class="cm-pk-bb"><b>' + esc(b.label) + '</b><small>' + esc(b.trail || '顶层标签') + ' · ' + b.notes.length + ' 条</small></span><span class="cm-pk-bc" aria-hidden="true">' + b.notes.length + '</span></button>';
      }
      h += '</div>';
    }
    if (bodyEl) { bodyEl.innerHTML = h; bodyEl.scrollTop = 0; }
    if (linksEl) linksEl.innerHTML = '<button type="button" class="cm-action cm-action--solid" data-cm-scroll="index">在群岛索引里展开 <span aria-hidden="true">↓</span></button>';
  }
  function renderNotePanel(k) {
    var n = NODES[k] || {}, pi = CLU16[k], pk = PEAKS[pi]; if (!pk || !panel) return;
    panel.setAttribute('data-island', String(pi));
    if (timeEl) timeEl.innerHTML = '<span class="cm-md-kicker">三级 · 笔记</span><i class="fa-regular fa-clock" aria-hidden="true"></i><span>' + esc(n.time || fmtDot(TS[k])) + '</span><span class="cm-md-dot" aria-hidden="true">·</span><span>位于「' + esc(pk.name) + '」</span>';
    var tags = (n.tags && n.tags.length) ? n.tags : [];
    var tHtml = '<span class="cm-md-label">标签</span>';
    if (tags.length) { for (var i5 = 0; i5 < tags.length; i5++) tHtml += '<span class="cm-tag">' + esc(tags[i5]) + '</span>'; }
    else tHtml += '<span class="cm-tag">未分类</span>';
    if (tagsEl) tagsEl.innerHTML = tHtml;
    var head = '<p class="cm-note-kicker">NOTE · 三级笔记 · ' + fmtDot(TS[k]) + '</p><h3 class="cm-note-h">' + esc(n.title || noteTitle(n)) + '</h3>';
    if (n.html != null && n.html !== '') {
      bodyEl.innerHTML = head + n.html; bodyEl.scrollTop = 0;
    } else if (typeof window.__atlasEnsureContent === 'function') {
      if (bodyEl) { bodyEl.innerHTML = head + '<div class="cm-loading">原文载入中，马上就好……</div>'; bodyEl.scrollTop = 0; }
      Promise.resolve().then(function () { return window.__atlasEnsureContent(); }).then(function () {
        if (selNode !== k || selPeakPanel) return;
        if (NODES[k] && NODES[k].html != null) renderNotePanel(k);
        else if (bodyEl) bodyEl.innerHTML = head + '<div class="cm-loading">这则笔记暂时没有可显示的正文。</div>';
      }).catch(function () {
        if (selNode !== k || selPeakPanel) return;
        if (bodyEl) bodyEl.innerHTML = head + '<div class="cm-loading">正文载入失败，请刷新页面重试。</div>';
      });
    } else if (bodyEl) {
      bodyEl.innerHTML = head + '<div class="cm-loading">这则笔记暂时没有可显示的正文。</div>'; bodyEl.scrollTop = 0;
    }
    if (linksEl) linksEl.innerHTML = (n.id || n.id === 0) ? '<button type="button" class="cm-action cm-action--solid" data-cm-jump="' + attr(n.id) + '">在宇宙图里看它的连线 <span aria-hidden="true">↗</span></button>' : '';
  }
  function selectPeak(pi, opts) {
    opts = opts || {}; pi = +pi || 0; if (pi < 0 || pi >= NP) return;
    var changed = pi !== activePeak; activePeak = pi;
    var brs = branchData[pi] || [], found = false;
    for (var i6 = 0; i6 < brs.length; i6++) { if (brs[i6].key === activeBranch) { found = true; break; } }
    if (changed || !found) activeBranch = brs.length ? brs[0].key : null;
    selNode = -1;
    if (opts.openPanel) { selPeakPanel = true; showPeakPanel(pi); if (panel) panel.classList.remove('hidden'); }
    else { selPeakPanel = false; hideDetail(); }
    if (stage) stage.setAttribute('data-island', String(pi));
    if (indexEl) indexEl.setAttribute('data-island', String(pi));
    if (opts.openPanel || opts.fromCanvas) autoScroll = true;
    explorerDirty = true;
    wake(opts.focusKey || null);
    announce('已展开一级主题「' + PEAKS[pi].name + '」，' + (aliveCounts[pi] || 0) + ' 条笔记，' + brs.length + ' 条标签分支。');
  }
  function selectBranch(key, opts) {
    opts = opts || {};
    var pi = activePeak, brs = branchData[pi] || [], bi = -1;
    for (var i7 = 0; i7 < brs.length; i7++) { if (brs[i7].key === key) { bi = i7; break; } }
    if (bi < 0) return;
    activeBranch = key; selNode = -1;
    if (selPeakPanel && panel && !panel.classList.contains('hidden')) { showPeakPanel(pi); }
    else { selPeakPanel = false; hideDetail(); }
    explorerDirty = true;
    wake(opts.focusKey || null);
    announce('二级标签分支「' + brs[bi].label + '」，' + brs[bi].notes.length + ' 条三级笔记。');
  }
  function selectNode(k, opts) {
    opts = opts || {}; k = +k; if (!(k >= 0 && k < NN)) return; if (!alive[k]) return;
    var pi = CLU16[k]; if (pi < 0 || pi >= NP) return;
    var key = noteBranchKey[k];
    if (pi !== activePeak) { activePeak = pi; activeBranch = key; }
    else if (activeBranch !== key) activeBranch = key;
    selNode = k; selPeakPanel = false;
    if (stage) stage.setAttribute('data-island', String(pi));
    if (indexEl) indexEl.setAttribute('data-island', String(pi));
    if (opts.fromCanvas || opts.fromExplorer) autoScroll = true;
    renderNotePanel(k);
    if (panel) panel.classList.remove('hidden');
    // 从索引点开笔记时，详情面板开在舞台右侧；小屏上舞台可能已滚出视口，把舞台带回视野
    if (opts.fromExplorer && stage && stage.getBoundingClientRect && panel) {
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      var pr = panel.getBoundingClientRect();
      var visible = Math.min(pr.bottom, vh) - Math.max(pr.top, 0);
      if (vh > 0 && pr.height > 0 && visible < Math.min(pr.height, 240) * 0.9) {
        try { stage.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err5) { try { stage.scrollIntoView(); } catch (err6) { } }
      }
    }
    explorerDirty = true;
    wake(opts.focusKey || null);
    announce('三级笔记「' + noteTitle(NODES[k]) + '」，位于「' + PEAKS[pi].name + '」的「' + leafLabel(key) + '」分支。');
  }
  function closeDetail() {
    var wasOpen = panel && !panel.classList.contains('hidden');
    hideDetail(); selNode = -1; selPeakPanel = false;
    explorerDirty = true; wake();
    if (wasOpen) announce('已关闭详情面板');
  }

  /* ------------------------------ 时间河 ------------------------------ */
  function applyRange() {
    var v = (+rng.value) / 1000;
    tCut = v >= 1 ? TMAX : (TMIN + (TMAX - TMIN) * clamp(v, 0, 1));
    computeFields();
    wake();
  }
  var playTimer = null, playing = false;
  function stopPlay() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    playing = false;
    if (playBtn) {
      playBtn.classList.remove('is-playing'); playBtn.setAttribute('aria-pressed', 'false');
      playBtn.setAttribute('aria-label', '播放时间河：看群岛随笔记时间一点点长出来');
      playBtn.title = '播放时间河：看群岛随笔记时间一点点长出来';
    }
  }
  function startPlay() {
    if (playing) return;
    if (+rng.value >= 1000) { rng.value = 0; applyRange(); }
    playing = true;
    if (playBtn) {
      playBtn.classList.add('is-playing'); playBtn.setAttribute('aria-pressed', 'true');
      playBtn.setAttribute('aria-label', '暂停时间河'); playBtn.title = '暂停时间河';
    }
    playTimer = setInterval(function () {
      var v = Math.min(1000, (+rng.value) + 7);
      rng.value = v; applyRange();
      if (v >= 1000) stopPlay();
    }, 45);
  }
  function setRange(v) { rng.value = v; applyRange(); }

  /* ------------------------------ 视图控制 ------------------------------ */
  function zoomAt(px, py, f) {
    var C = curCam(), B = activeBase(), O = activeOrigin();
    var k0 = C.k, k1 = clamp(k0 * f, KMIN, KMAX); if (Math.abs(k1 - k0) < 1e-5) return;
    var wx = C.x + (px - O.ox) / (B * k0), wy = C.y + (py - O.oy) / (B * k0);
    C.k = k1; C.x = wx - (px - O.ox) / (B * k1); C.y = wy - (py - O.oy) / (B * k1);
    clampCam(C); wake();
  }
  function nudgeView(dx, dy) {
    var C = curCam(), B = activeBase(); var s = 42 / (B * C.k);
    C.x += dx * s; C.y += dy * s; clampCam(C); wake();
  }
  function resetCamera() {
    if (mode === '3d') { cam3.x = fit3D.cx; cam3.y = fit3D.cy; cam3.k = 1; }
    else { cam2.x = fit2D.cx; cam2.y = fit2D.cy; cam2.k = 1; }
  }
  /*
   * resetView 只复位当前模式相机；mpReset 走完整重置（2D + 时间回满）。
   */
  function resetView() { resetCamera(); wake(); }
  function setMode(m) {
    if (m !== '2d' && m !== '3d') return;
    var changed = m !== mode; mode = m;
    if (changed) { hideTip(); hover = null; if (cv) cv.classList.remove('is-point'); }
    if (b2d) { b2d.classList.toggle('is-on', m === '2d'); b2d.setAttribute('aria-pressed', m === '2d'); }
    if (b3d) { b3d.classList.toggle('is-on', m === '3d'); b3d.setAttribute('aria-pressed', m === '3d'); }
    if (changed) announce(m === '3d' ? '已切换到立体地形' : '已切换到平面等高线');
    wake();
  }

  /* ------------------------------ 尺寸 ------------------------------ */
  function measureSize() {
    if (!stage || !cv) return;
    var rect = stage.getBoundingClientRect();
    var w = Math.round(rect.width), h = Math.round(rect.height);
    if (!w || !h) return;
    var ndpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === W && h === Hpx && ndpr === dpr && cv.width === Math.round(w * ndpr)) return;
    W = w; Hpx = h; dpr = ndpr;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hpx * dpr);
    computeLayout();
    paperKey = ''; terrainDirty = true;
    wake();
  }

  /* ------------------------------ 指针交互 ------------------------------ */
  var ptrs = {}, dragId = null, dragging = false, dragMoved = false, dragStart = null, pinch = null;
  function canvasPoint(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var pt = canvasPoint(e);
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
    var ids = Object.keys(ptrs);
    if (ids.length === 1) {
      dragging = true; dragMoved = false; dragId = e.pointerId; pinch = null;
      var C = curCam();
      dragStart = { x: e.clientX, y: e.clientY, cx: C.x, cy: C.y };
      hover = null; hideTip(); cv.classList.remove('is-point');
    } else if (ids.length === 2) {
      dragging = false; dragId = null; dragMoved = true;
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      var C2 = curCam();
      pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, k: C2.k, x: C2.x, y: C2.y };
    }
  }
  function onPointerMove(e) {
    if (ptrs[e.pointerId]) { ptrs[e.pointerId].x = e.clientX; ptrs[e.pointerId].y = e.clientY; }
    var ids = Object.keys(ptrs);
    if (ids.length === 2 && pinch) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]], C = curCam(), B = activeBase(), O = activeOrigin();
      var r = cv.getBoundingClientRect();
      var nmx = (a.x + b.x) / 2 - r.left, nmy = (a.y + b.y) / 2 - r.top;
      var omx = pinch.mx - r.left, omy = pinch.my - r.top;
      var wx = pinch.x + (omx - O.ox) / (B * pinch.k), wy = pinch.y + (omy - O.oy) / (B * pinch.k);
      var kk = clamp(pinch.k * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d), KMIN, KMAX);
      C.k = kk; C.x = wx - (nmx - O.ox) / (B * kk); C.y = wy - (nmy - O.oy) / (B * kk);
      clampCam(C); wake(); return;
    }
    if (dragging && e.pointerId === dragId) {
      var dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
      if (!dragMoved && Math.hypot(dx, dy) > 4) { dragMoved = true; cv.classList.add('is-drag'); }
      if (dragMoved) {
        var C3 = curCam(), B3 = activeBase();
        C3.x = dragStart.cx - dx / (B3 * C3.k); C3.y = dragStart.cy - dy / (B3 * C3.k);
        clampCam(C3); wake();
      }
      return;
    }
    if (e.pointerType === 'mouse') { var pt = canvasPoint(e); hoverAt(pt.x, pt.y); }
  }
  function onPointerUp(e) {
    var id = e.pointerId;
    delete ptrs[id];
    var left = Object.keys(ptrs).length;
    try { cv.releasePointerCapture(id); } catch (err) { }
    if (left === 1) { pinch = null; dragging = false; dragId = null; dragMoved = true; return; }
    if (left > 1) return;
    var wasDrag = dragMoved || e.type === 'pointercancel';
    dragging = false; dragId = null; pinch = null; dragMoved = false;
    cv.classList.remove('is-drag');
    if (e.type === 'pointercancel') { wake(); return; }
    if (!wasDrag) {
      var pt = canvasPoint(e); handleClick(pt.x, pt.y);
    } else if (e.pointerType === 'mouse') {
      var p2 = canvasPoint(e); hoverAt(p2.x, p2.y);
    }
  }
  function handleClick(px, py) {
    var hit = hitTest(px, py);
    if (!hit) return;
    if (hit.type === 'note') selectNode(hit.index, { fromCanvas: true });
    else selectPeak(hit.index, { openPanel: true, fromCanvas: true });
  }

  /* ------------------------------ 绑定事件 ------------------------------ */
  function bindAll() {
    cv.addEventListener('pointerdown', onPointerDown);
    cv.addEventListener('pointermove', onPointerMove);
    cv.addEventListener('pointerup', onPointerUp);
    cv.addEventListener('pointercancel', onPointerUp);
    cv.addEventListener('pointerleave', function () { if (!dragging && !pinch) { hover = null; cv.classList.remove('is-point'); hideTip(); wake(); } });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var pt = canvasPoint(e);
      zoomAt(pt.x, pt.y, Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0014)));
      var p2 = canvasPoint(e); hoverAt(p2.x, p2.y);
    }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      var k = e.key, handled = true;
      if (k === '+' || k === '=') zoomAt(W / 2, Hpx / 2, 1.2);
      else if (k === '-' || k === '_' || k === '–') zoomAt(W / 2, Hpx / 2, 1 / 1.2);
      else if (k === '0') resetCamera(), wake();
      else if (k === 'ArrowLeft') nudgeView(-1, 0);
      else if (k === 'ArrowRight') nudgeView(1, 0);
      else if (k === 'ArrowUp') nudgeView(0, -1);
      else if (k === 'ArrowDown') nudgeView(0, 1);
      else if (k === 'Escape') closeDetail();
      else handled = false;
      if (handled) e.preventDefault();
    });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    if (b2d) b2d.addEventListener('click', function () { setMode('2d'); });
    if (b3d) b3d.addEventListener('click', function () { setMode('3d'); });
    if (bDots) bDots.addEventListener('click', function () {
      showDots = !showDots; bDots.classList.toggle('is-on', showDots); bDots.setAttribute('aria-pressed', String(showDots));
      hideTip(); hover = null; wake(); announce(showDots ? '已显示笔记点' : '已隐藏笔记点');
    });
    if (bNames) bNames.addEventListener('click', function () {
      showNames = !showNames; bNames.classList.toggle('is-on', showNames); bNames.setAttribute('aria-pressed', String(showNames));
      hideTip(); hover = null; wake(); announce(showNames ? '已显示峰名' : '已隐藏峰名与锚点');
    });
    if (bReset) bReset.addEventListener('click', function () {
      stopPlay(); setMode('2d'); resetCamera(); setRange(1000);
      announce('视图、时间河与主题切换均已复原到初始状态');
    });
    if (bZoomIn) bZoomIn.addEventListener('click', function () { zoomAt(W / 2, Hpx / 2, 1.25); });
    if (bZoomOut) bZoomOut.addEventListener('click', function () { zoomAt(W / 2, Hpx / 2, 1 / 1.25); });

    if (rng) {
      rng.addEventListener('input', function () { applyRange(); });
      rng.addEventListener('change', function () { applyRange(); });
    }
    if (playBtn) playBtn.addEventListener('click', function () { if (playing) stopPlay(); else startPlay(); });

    if (indexEl) indexEl.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-fk]') : null; if (!b) return;
      var fk = b.getAttribute('data-fk');
      if (b.classList.contains('cm-theme')) { selectPeak(+b.getAttribute('data-pi'), { focusKey: fk }); }
      else if (b.classList.contains('cm-branch')) { var brs = branchData[activePeak] || []; var br = brs[+b.getAttribute('data-bi')]; if (br) selectBranch(br.key, { focusKey: fk }); }
      else if (b.classList.contains('cm-note')) { selectNode(+b.getAttribute('data-k'), { focusKey: fk, fromExplorer: true }); }
    });
    if (panel) panel.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.id === 'mdClose') { closeDetail(); return; }
      if (b.hasAttribute('data-cm-branch')) { selectBranch(b.getAttribute('data-cm-branch'), { focusKey: null }); return; }
      if (b.hasAttribute('data-cm-jump')) {
        var id = b.getAttribute('data-cm-jump');
        if (typeof window.jumpTo === 'function' && id) window.jumpTo(id);
        return;
      }
      if (b.hasAttribute('data-cm-scroll')) {
        if (indexEl && indexEl.scrollIntoView) { try { indexEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err2) { indexEl.scrollIntoView(); } }
        var act = indexEl && indexEl.querySelector('.cm-theme[aria-pressed="true"]'); if (act) { try { act.focus({ preventScroll: true }); } catch (err3) { } }
        return;
      }
    });
    if (panel && panel.addEventListener) {
      panel.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel && !panel.classList.contains('hidden')) { e.stopPropagation(); closeDetail(); } });
    }
    // Esc 关闭认知地图详情：无论焦点在画布、索引按钮还是页面其它位置都生效
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && panel && !panel.classList.contains('hidden')) closeDetail();
    });

    document.addEventListener('nbu:themechange', syncTheme);
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () { syncTheme(); });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      }
    } catch (err4) { }
  }
  function syncTheme() {
    var d = document.documentElement.getAttribute('data-theme') === 'dark';
    if (d === dark) return;
    dark = d; paperKey = ''; terrainDirty = true; rasters = buildRasters();
    wake();
  }

  /* ------------------------------ 启动 ------------------------------ */
  function showStale(text) {
    if (stale) { stale.classList.remove('hidden'); if (text) { var sp = stale.querySelector('.cm-stale-msg'); if (sp) sp.textContent = text; } }
    if (stage) stage.style.display = 'none';
    if (indexEl) indexEl.style.display = 'none';
  }
  function boot() {
    wrap = document.getElementById('mapWrap'); stage = document.getElementById('cmStage'); stale = document.getElementById('mapStale');
    if (!wrap || !stage) return;
    cv = document.getElementById('mapCv');
    if (!cv || !cv.getContext) { showStale('认知地图需要支持 Canvas 的浏览器；请换用较新的浏览器打开。'); return; }
    ctx = cv.getContext('2d');
    if (!ctx) { showStale('认知地图需要支持 Canvas 的浏览器；请换用较新的浏览器打开。'); return; }

    // 数据完整性校验（与原逻辑一致：缺 _map 时显示 #mapStale）
    if (!MAP || !PTS.length || !PEAKS.length || !NN) { showStale(); return; }

    tip = document.getElementById('mpTip'); panel = document.getElementById('mapDetail'); rng = document.getElementById('mpRange'); playBtn = document.getElementById('mpPlay'); dateEl = document.getElementById('mpDate'); statsEl = document.getElementById('cmStats');
    themesEl = document.getElementById('cmThemes'); dossierEl = document.getElementById('cmDossier'); branchesEl = document.getElementById('cmBranches'); notesEl = document.getElementById('cmNotes'); branchHintEl = document.getElementById('cmBranchHint');
    indexEl = document.getElementById('cmIndex'); indexSumEl = document.getElementById('cmIndexSum'); branchTotalEl = document.getElementById('cmBranchTotal'); branchSubEl = document.getElementById('cmBranchSub'); noteTotalEl = document.getElementById('cmNoteTotal'); noteSubEl = document.getElementById('cmNoteSub');
    timeEl = document.getElementById('mdTime'); tagsEl = document.getElementById('mdTags'); bodyEl = document.getElementById('mdBody'); linksEl = document.getElementById('mdLinks'); liveEl = document.getElementById('cmLive');
    b2d = document.getElementById('mp2d'); b3d = document.getElementById('mp3d'); bDots = document.getElementById('mpDots'); bNames = document.getElementById('mpNames'); bReset = document.getElementById('mpReset'); bZoomIn = document.getElementById('cmZoomIn'); bZoomOut = document.getElementById('cmZoomOut');

    // 每个笔记 → 所属二级分支 key（最细叶子标签）
    for (i = 0; i < NN; i++) noteBranchKey[i] = leafKey(NODES[i]);
    try { if (typeof CanvasRenderingContext2D !== 'undefined') HAS_LS = ('letterSpacing' in CanvasRenderingContext2D.prototype); } catch (e5) { HAS_LS = false; }

    dark = document.documentElement.getAttribute('data-theme') === 'dark';
    computeFit();
    // 布局（首次）
    var rect = stage.getBoundingClientRect(); W = Math.round(rect.width); Hpx = Math.round(rect.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W && Hpx) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hpx * dpr); computeLayout(); }
    tCut = TMAX;
    computeFields();
    // 初始一线：默认展开笔记最多的一峰
    var bestP = 0; for (var p0 = 1; p0 < NP; p0++) { if (peakTotal[p0] > peakTotal[bestP]) bestP = p0; }
    activePeak = bestP;
    var initBrs = branchData[bestP] || [];
    activeBranch = initBrs.length ? initBrs[0].key : null;
    bindAll();
    window.__cogmapWake = function () { wake(); };
    window.selectMapNode = function (k) {
      if (k == null || +k < 0) { closeDetail(); return; }
      selectNode(+k, {});
    };
    // 只读调试取点（供自动化断言峰与笔记的屏幕坐标，不参与界面）
    window.__cogmapDebug = function () {
      var out = {
        mode: mode, activePeak: activePeak, activeBranch: activeBranch, selNode: selNode, dark: dark,
        showDots: showDots, showNames: showNames, tCut: tCut, TMIN: TMIN, TMAX: TMAX, W: W, Hpx: Hpx,
        cam2: { x: cam2.x, y: cam2.y, k: cam2.k }, cam3: { x: cam3.x, y: cam3.y, k: cam3.k },
        stage: { x: cv.getBoundingClientRect().left, y: cv.getBoundingClientRect().top, w: stage.getBoundingClientRect().width, h: stage.getBoundingClientRect().height },
        peaks: [], labels: [], notes: []
      };
      var p, k;
      for (p = 0; p < NP; p++) {
        out.peaks.push({ i: p, name: PEAKS[p].name, alive: aliveCounts[p] | 0, anchor: peakScr[p] ? { x: Math.round(peakScr[p].x), y: Math.round(peakScr[p].y) } : null, label: labelRects[p] ? { x: Math.round(labelRects[p].x), y: Math.round(labelRects[p].y), w: Math.round(labelRects[p].w), h: Math.round(labelRects[p].h) } : null });
      }
      var arr = peakNotes[activePeak] || [];
      var bset = {}; var brs = branchData[activePeak] || [];
      for (p = 0; p < brs.length; p++) { var ns = brs[p] ? brs[p].notes : []; for (k = 0; k < ns.length; k++) bset[ns[k]] = 1; }
      for (k = 0; k < NN; k++) {
        if (!bset[k] || !alive[k]) continue;
        out.notes.push({ k: k, x: Math.round(screenPts[k * 2]), y: Math.round(screenPts[k * 2 + 1]) });
      }
      return out;
    };
    draw();
    explorerDirty = false; renderIndex(null); updateChrome();
    if (b2d) { b2d.classList.add('is-on'); b2d.setAttribute('aria-pressed', 'true'); }
    if (b3d) { b3d.classList.remove('is-on'); b3d.setAttribute('aria-pressed', 'false'); }
    if (bDots) { bDots.classList.toggle('is-on', showDots); bDots.setAttribute('aria-pressed', 'true'); }
    if (bNames) { bNames.classList.toggle('is-on', showNames); bNames.setAttribute('aria-pressed', 'true'); }

    if (window.ResizeObserver) {
      try { var ro = new ResizeObserver(function () { measureSize(); }); ro.observe(stage); } catch (e6) { }
    }
    window.addEventListener('resize', measureSize);
    if (document.readyState !== 'complete') window.addEventListener('load', measureSize);
    // 若首帧后尺寸变化（字体/布局），再量一次
    setTimeout(measureSize, 120);
  }

  boot();
})();
