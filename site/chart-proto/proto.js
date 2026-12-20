/* 실거래 전광판 그래프 시안 — 평형을 누르면 최근 10건 아래에 가격 흐름 그래프가 나온다.
   시안 A: 건별 꺾은선 + 기간(6개월~전체)
   시안 B: 건별·월·분기 단위 선택 + 가격 범위(최고~최저) + 아래 거래량 막대(주식 차트처럼 두 칸)
   시안 C: 같은 단지 다른 평형·비슷한 평형과 비교 + 가격/평당가 전환 (분기 중간값)
   시안 D: B + C — 건별·월·분기 단위, 이 평형의 최고~최저 막대와 거래량, 다른 평형 비교(선), 가격/평당가
   자료: hist-old.js(평형별 전체 거래를 2026-12-19에 얼려 둔 것. 다듬은 E안은 chart-e.js) · data.js(평형 목록·기준 시각) */
(function () {
  'use strict';
  var D = window.APG, H = window.APG_HIST_OLD;
  if (!D || !H || !D.cfg) return;

  var VAR = ((location.search.match(/[?&]v=([abcd])/i) || [])[1] || 'a').toLowerCase();
  var END = Date.UTC(+D.asOf.slice(0, 4), +D.asOf.slice(5, 7) - 1, +D.asOf.slice(8, 10));
  var NS = 'http://www.w3.org/2000/svg';
  var RANGES = [['6개월', 6], ['1년', 12], ['3년', 36], ['5년', 60], ['10년', 120], ['전체', 0]];
  var UNITS = [['건별', 'd'], ['월', 'm'], ['분기', 'q']];
  var SLOTS = ['var(--s1)', 'var(--s2)', 'var(--s3)'];

  /* 평형 목록 */
  var G = D.cfg.map(function (l, i) {
    var f = l.split('|');
    return { i: i, zone: +f[0], unit: f[1], name: f[3], py: parseFloat(f[3]) || 0 };
  });

  /* ── 작은 도구 ── */
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function s(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function ms(d) { return Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)); }
  function back(t, m) { var x = new Date(t); x.setUTCMonth(x.getUTCMonth() - m); return x.getTime(); }
  function ymd(d) { return d.slice(2, 4) + '.' + d.slice(4, 6) + '.' + d.slice(6, 8); }
  function eok(p) { var e = p / 10000; return (e >= 100 ? Math.round(e) : Math.round(e * 10) / 10) + '억'; }
  function full(p) { var e = Math.floor(p / 10000), r = Math.round(p % 10000); return (e ? e + '억' : '') + (r ? (e ? ' ' : '') + r.toLocaleString('ko-KR') + (e ? '' : '만') : ''); }
  function perPy(p) { var e = p / 10000; return (Math.round(e * 100) / 100) + '억'; }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
  function pct(a, b) { var v = (b / a - 1) * 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; }

  var cache = {};
  function trades(i) {
    if (cache[i]) return cache[i];
    var str = H.h[i] || '';
    return (cache[i] = str ? str.split(';').map(function (x) {
      var f = x.split(',');
      return { d: f[0], t: ms(f[0]), p: +f[1], fl: f[2], dong: f[3], D: f[4] === 'D' };
    }) : []);
  }

  /* 눈금: 억 단위로 3~5개 */
  function yTicks(lo, hi, unit) {
    var span = Math.max(hi - lo, unit * 0.5), steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];
    var st = unit;
    for (var k = 0; k < steps.length; k++) { st = steps[k] * unit; if (span / st <= 4.5) break; }
    var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
    for (var v = a; v <= b + st / 2; v += st) out.push(Math.round(v * 1000) / 1000);
    return out;
  }
  function xTicks(t0, t1, px) {
    var months = (t1 - t0) / (30.44 * 864e5), out = [], d = new Date(t0), y = d.getUTCFullYear(), m = d.getUTCMonth();
    if (months <= 15) {
      var every = months <= 7 ? 1 : 3;
      for (var t = Date.UTC(y, m + 1, 1); t <= t1; ) { var dd = new Date(t); if (dd.getUTCMonth() % every === 0) out.push({ t: t, l: (dd.getUTCMonth() === 0 ? String(dd.getUTCFullYear()).slice(2) + '.' : '') + (dd.getUTCMonth() + 1) + '월' }); t = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + 1, 1); }
    } else {
      var years = months / 12, ev = years <= 6 ? 1 : years <= 12 ? 2 : 5;
      if (px < 420 && ev === 1 && years > 4) ev = 2;
      for (var yy = y + 1; Date.UTC(yy, 0, 1) <= t1; yy++) if (yy % ev === 0) out.push({ t: Date.UTC(yy, 0, 1), l: String(yy) });
    }
    return out;
  }

  /* 기간 단위로 묶기 */
  function bucketKey(t, u) { var d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(); return u === 'm' ? y * 100 + m : y * 10 + Math.floor(m / 3); }
  function bucketSpan(key, u) {
    if (u === 'm') { var y = Math.floor(key / 100), m = key % 100; return [Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1)]; }
    var yq = Math.floor(key / 10), q = key % 10; return [Date.UTC(yq, q * 3, 1), Date.UTC(yq, q * 3 + 3, 1)];
  }
  function bucketLabel(key, u) { return u === 'm' ? Math.floor(key / 100) + '년 ' + (key % 100 + 1) + '월' : Math.floor(key / 10) + '년 ' + (key % 10 + 1) + '분기'; }
  function buckets(pts, u, val) {
    var map = {}, order = [];
    pts.forEach(function (p) { var k = bucketKey(p.t, u); if (!map[k]) { map[k] = []; order.push(k); } map[k].push(val ? val(p) : p.p); });
    return order.map(function (k) {
      var v = map[k], sp = bucketSpan(k, u);
      return { k: k, t: (sp[0] + sp[1]) / 2, t0: sp[0], t1: sp[1], n: v.length, med: median(v), lo: Math.min.apply(null, v), hi: Math.max.apply(null, v), label: bucketLabel(k, u) };
    });
  }

  /* ── 그래프 한 개 ── */
  function Chart(body, g) {
    this.g = g; this.range = 3; this.unit = 'm'; this.mode = 'price'; this.cmp = null;
    var box = this.box = h('div', 'ch');
    var head = h('div', 'ch-head');
    head.appendChild(h('b', 'ch-title', '가격 흐름'));
    this.sum = h('span', 'ch-sum');
    head.appendChild(this.sum);
    box.appendChild(head);
    var ctl = this.ctl = h('div', 'ch-ctl');
    box.appendChild(ctl);
    this.seg(ctl, RANGES.map(function (r, k) { return [r[0], k]; }), 'range', '기간');
    if (VAR === 'b' || VAR === 'd') this.seg(ctl, UNITS.map(function (u) { return [u[0], u[1]]; }), 'unit', '단위');
    if (VAR === 'c' || VAR === 'd') this.seg(ctl, [['가격', 'price'], ['평당가', 'py']], 'mode', '보기');
    if (VAR === 'c' || VAR === 'd') { this.chips = h('div', 'ch-chips'); box.appendChild(this.chips); this.makeChips(); }
    this.plot = h('div', 'ch-plot');
    this.tip = h('div', 'ch-tip'); this.tip.hidden = true;
    this.plot.appendChild(this.tip);
    box.appendChild(this.plot);
    this.msg = h('p', 'ch-msg'); box.appendChild(this.msg);
    var tv = h('details', 'ch-tbl'); var sm = h('summary', null, '표로 보기'); tv.appendChild(sm);
    this.tbl = h('div', 't-wrap'); tv.appendChild(this.tbl); box.appendChild(tv);
    var self = this;
    tv.addEventListener('toggle', function () { if (tv.open) self.table(); });
    body.appendChild(box);
    if (window.ResizeObserver) { var w0 = 0; new ResizeObserver(function () { var w = self.plot.clientWidth; if (w && Math.abs(w - w0) > 4) { w0 = w; self.draw(); } }).observe(this.plot); }
  }
  Chart.prototype.seg = function (parent, items, key, label) {
    var self = this, wrap = h('div', 'seg'); wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', label);
    items.forEach(function (it) {
      var b = h('button', null, it[0]); b.type = 'button';
      b.setAttribute('aria-pressed', String(self[key] === it[1]));
      b.addEventListener('click', function () {
        self[key] = it[1];
        wrap.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        self.draw(); if (self.box.querySelector('.ch-tbl').open) self.table();
      });
      wrap.appendChild(b);
    });
    parent.appendChild(wrap);
  };
  /* 시안 C: 비교할 평형 고르기(최대 2개) — 같은 단지의 다른 평형, 다른 단지의 비슷한 평형 */
  Chart.prototype.makeChips = function () {
    var g = this.g, self = this;
    var same = G.filter(function (x) { return x.unit === g.unit && x.i !== g.i && trades(x.i).length; })
      .sort(function (a, b) { return Math.abs(a.py - g.py) - Math.abs(b.py - g.py); }).slice(0, 4)
      .sort(function (a, b) { return a.py - b.py; });
    var near = G.filter(function (x) { return x.unit !== g.unit && Math.abs(x.py - g.py) <= 6 && trades(x.i).length >= 8; })
      .sort(function (a, b) { return (a.zone !== g.zone) - (b.zone !== g.zone) || Math.abs(a.py - g.py) - Math.abs(b.py - g.py); }).slice(0, 2);
    this.cands = same.concat(near);
    this.cmp = [];
    // 처음에는 같은 단지에서 평형이 가장 가까운 것 하나를 골라 둔다
    var first = same.slice().sort(function (a, b) { return Math.abs(a.py - g.py) - Math.abs(b.py - g.py); })[0] || near[0];
    if (first && VAR === 'c') this.cmp.push({ g: first, c: SLOTS[1] });
    this.chips.appendChild(h('span', 'ch-chips-lab', '비교'));
    var key = h('span', 'chip-key'); key.style.setProperty('--k', SLOTS[0]);
    var me = h('span', 'cmp me'); me.appendChild(key); me.appendChild(document.createTextNode(this.label(g)));
    this.chips.appendChild(me);
    this.cands.forEach(function (x) {
      var b = h('button', 'cmp'); b.type = 'button';
      var k = h('span', 'chip-key'); b.appendChild(k); b.appendChild(document.createTextNode(self.label(x)));
      function sync() { var on = self.cmp.filter(function (c) { return c.g === x; })[0]; b.setAttribute('aria-pressed', String(!!on)); k.style.setProperty('--k', on ? on.c : 'transparent'); }
      b.addEventListener('click', function () {
        var on = self.cmp.filter(function (c) { return c.g === x; })[0];
        if (on) self.cmp.splice(self.cmp.indexOf(on), 1);
        else {
          if (self.cmp.length >= 2) self.cmp.shift();
          var used = self.cmp.map(function (c) { return c.c; });
          self.cmp.push({ g: x, c: SLOTS[1] === used[0] ? SLOTS[2] : SLOTS[1] });
        }
        self.chips.querySelectorAll('button.cmp').forEach(function (bb) { bb._sync(); });
        self.draw(); if (self.box.querySelector('.ch-tbl').open) self.table();
      });
      b._sync = sync; sync();
      self.chips.appendChild(b);
    });
  };
  Chart.prototype.label = function (x) { return x.unit === this.g.unit ? x.name : x.unit + ' ' + x.name; };
  Chart.prototype.span = function () {
    var all = trades(this.g.i), m = RANGES[this.range][1];
    var t0 = m ? back(END, m) : (all.length ? Date.UTC(new Date(all[0].t).getUTCFullYear(), 0, 1) : back(END, 12));
    return [t0, END];
  };

  /* 그리기 */
  Chart.prototype.draw = function () {
    var W = this.plot.clientWidth; if (!W) return;
    var sp = this.span(), t0 = sp[0], t1 = sp[1];
    var pts = trades(this.g.i).filter(function (p) { return p.t >= t0 && p.t <= t1; });
    var old = this.plot.querySelector('svg'); if (old) old.remove();
    this.tip.hidden = true;
    this.msg.textContent = '';
    if (VAR === 'c') return this.drawC(W, t0, t1);
    if (VAR === 'd') return this.drawD(W, t0, t1, pts);
    // 요약: 기간 안 거래 수 · 최고 · 처음→끝
    if (pts.length) {
      var hi = pts.reduce(function (a, b) { return b.p >= a.p ? b : a; });
      this.sum.textContent = pts.length + '건 · 최고 ' + eok(hi.p) + (pts.length > 1 ? ' · 처음 대비 ' + pct(pts[0].p, pts[pts.length - 1].p) : '');
    } else this.sum.textContent = '거래 없음';
    if (pts.length < 2) this.msg.textContent = '이 기간에는 거래가 ' + pts.length + '건뿐이에요. 기간을 늘려 보세요.';
    if (VAR === 'b' && this.unit !== 'd') return this.drawB(W, t0, t1, pts);
    return this.drawA(W, t0, t1, pts, VAR === 'b');
  };

  function frame(W, Hh, m) { return { W: W, H: Hh, L: m[0], R: W - m[1], T: m[2], B: Hh - m[3] }; }
  function axes(svg, f, x, y, ticks, xt, fmt) {
    var gy = s('g', { class: 'ax' }, svg);
    ticks.forEach(function (v) {
      var yy = y(v); if (yy < f.T - 1 || yy > f.B + 1) return;
      s('line', { x1: f.L, x2: f.R, y1: yy, y2: yy, class: 'grid' }, gy);
      var tx = s('text', { x: f.L - 6, y: yy + 4, 'text-anchor': 'end' }, gy); tx.textContent = fmt(v);
    });
    xt.forEach(function (k) {
      var xx = x(k.t); if (xx < f.L + 8 || xx > f.R - 8) return;
      s('line', { x1: xx, x2: xx, y1: f.B, y2: f.B + 4, class: 'tick' }, gy);
      var tx = s('text', { x: xx, y: f.B + 17, 'text-anchor': 'middle' }, gy); tx.textContent = k.l;
    });
    s('line', { x1: f.L, x2: f.R, y1: f.B, y2: f.B, class: 'base' }, gy);
  }
  function scaleX(f, t0, t1) { return function (t) { return f.L + (t - t0) / (t1 - t0 || 1) * (f.R - f.L); }; }
  function scaleY(f, lo, hi) { return function (v) { return f.B - (v - lo) / (hi - lo || 1) * (f.B - f.T); }; }
  function eokTick(v) { return (Math.round(v / 1000) / 10) + '억'; }

  /* 시안 A (그리고 B의 '건별'): 거래 하나하나를 잇는 꺾은선 */
  Chart.prototype.drawA = function (W, t0, t1, pts, withVol) {
    var small = W < 520, Hh = small ? 230 : 260, VH = withVol ? 64 : 0;
    var f = frame(W, Hh, [46, 14, 16, 26 + (VH ? VH + 12 : 0)]);
    var svg = s('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': this.g.unit + ' ' + this.g.name + ' 가격 흐름 그래프' });
    if (!pts.length) { this.plot.insertBefore(svg, this.tip); return; }
    var lo = Math.min.apply(null, pts.map(function (p) { return p.p; })), hi = Math.max.apply(null, pts.map(function (p) { return p.p; }));
    var ticks = yTicks(lo, hi, 10000), ylo = ticks[0], yhi = ticks[ticks.length - 1];
    var x = scaleX(f, t0, t1), y = scaleY(f, ylo, yhi);
    axes(svg, f, x, y, ticks, xTicks(t0, t1, W), eokTick);
    var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + x(p.t).toFixed(1) + ',' + y(p.p).toFixed(1); }).join('');
    s('path', { d: d, class: 'ln' }, svg);
    if ((f.R - f.L) / Math.max(1, pts.length) >= 12) pts.forEach(function (p) { s('circle', { cx: x(p.t), cy: y(p.p), r: 3, class: 'dot' }, svg); });
    // 최고가·최근 거래만 글자로
    var top = pts.reduce(function (a, b) { return b.p >= a.p ? b : a; }), last = pts[pts.length - 1];
    s('circle', { cx: x(top.t), cy: y(top.p), r: 5, class: 'dot-up' }, svg);
    this.flag(svg, x(top.t), y(top.p), '최고 ' + eok(top.p), f, 'up');
    if (last !== top) { s('circle', { cx: x(last.t), cy: y(last.p), r: 4.5, class: 'dot-last' }, svg); this.flag(svg, x(last.t), y(last.p), '최근 ' + eok(last.p), f, 'last'); }
    if (VH) this.vol(svg, f, x, t0, t1, buckets(pts, 'm'), 'm');
    this.hover(svg, f, x, pts.map(function (p) { return { t: p.t, ys: [y(p.p)], rows: [[null, full(p.p)]], head: ymd(p.d), sub: [p.fl !== '' ? p.fl + '층' : '', p.dong ? p.dong + '동' : '', p.D ? '직거래' : ''].filter(Boolean).join(' · ') }; }));
    this.plot.insertBefore(svg, this.tip);
  };
  /* 글자 꼬리표: 점 위(공간 없으면 아래), 그래프 밖으로 안 나가게 */
  Chart.prototype.flag = function (svg, px, py, text, f, kind) {
    var placed = svg._flags || (svg._flags = []), tw = text.length * 7.5 + 8;
    function box(xx, yy) { return { a: xx - tw / 2, b: xx + tw / 2, t: yy - 12, u: yy + 3 }; }
    function hits(bx) { return placed.some(function (o) { return bx.a < o.b && bx.b > o.a && bx.t < o.u && bx.u > o.t; }); }
    var xx = Math.min(Math.max(px, f.L + tw / 2), f.R - tw / 2);
    var tries = [py - 12, py + 20, py - 28, py + 36];
    if (py - 26 <= f.T - 10) tries = [py + 20, py + 36, py - 12];
    var yy = tries[0];
    for (var k = 0; k < tries.length; k++) { if (!hits(box(xx, tries[k]))) { yy = tries[k]; break; } }
    if (hits(box(xx, yy))) { xx = Math.max(f.L + tw / 2, xx - tw - 6); }
    placed.push(box(xx, yy));
    var t = s('text', { x: xx, y: yy, 'text-anchor': 'middle', class: 'flag flag-' + kind }, svg); t.textContent = text;
  };
  /* 아래 칸: 거래량 막대(달·분기별 건수) — 가격과 다른 축이라 칸을 따로 둔다 */
  Chart.prototype.vol = function (svg, f, x, t0, t1, bs, u) {
    var top = f.B + 26, bot = f.H - 6, mx = Math.max.apply(null, bs.map(function (b) { return b.n; }).concat([1]));
    var lab = s('text', { x: f.L - 6, y: top + 9, 'text-anchor': 'end', class: 'vlab' }, svg); lab.textContent = mx + '건';
    var lab2 = s('text', { x: f.L - 6, y: bot, 'text-anchor': 'end', class: 'vlab' }, svg); lab2.textContent = '거래';
    s('line', { x1: f.L, x2: f.R, y1: bot, y2: bot, class: 'base' }, svg);
    bs.forEach(function (b) {
      var a = Math.max(x(Math.max(b.t0, t0)), f.L), z = Math.min(x(Math.min(b.t1, t1)), f.R), w = Math.max(2, (z - a) - 2);
      var hgt = Math.max(2, (bot - top) * b.n / mx);
      s('rect', { x: (a + z) / 2 - w / 2, y: bot - hgt, width: w, height: hgt, rx: Math.min(2, w / 2), class: 'vbar' }, svg);
    });
  };

  /* 시안 B (월·분기): 기간마다 최고~최저 막대 + 중간값을 잇는 선 + 아래 거래량 */
  Chart.prototype.drawB = function (W, t0, t1, pts) {
    var small = W < 520, Hh = small ? 280 : 310, u = this.unit;
    var f = frame(W, Hh, [46, 14, 16, 26 + 64 + 12]);
    var svg = s('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': this.g.unit + ' ' + this.g.name + ' 기간별 가격 범위와 거래량' });
    if (!pts.length) { this.plot.insertBefore(svg, this.tip); return; }
    var bs = buckets(pts, u);
    var lo = Math.min.apply(null, bs.map(function (b) { return b.lo; })), hi = Math.max.apply(null, bs.map(function (b) { return b.hi; }));
    var ticks = yTicks(lo, hi, 10000), x = scaleX(f, t0, t1), y = scaleY(f, ticks[0], ticks[ticks.length - 1]);
    axes(svg, f, x, y, ticks, xTicks(t0, t1, W), eokTick);
    bs.forEach(function (b) {
      var bw = Math.max(3, Math.min(12, (x(b.t1) - x(b.t0)) * 0.55)), xx = x(b.t);
      var y1 = y(b.hi), y2 = y(b.lo), hh = Math.max(3, y2 - y1);
      s('rect', { x: xx - bw / 2, y: y1 - (hh === 3 ? 1.5 : 0), width: bw, height: hh, rx: Math.min(2, bw / 2), class: 'band' }, svg);
    });
    s('path', { d: bs.map(function (b, k) { return (k ? 'L' : 'M') + x(b.t).toFixed(1) + ',' + y(b.med).toFixed(1); }).join(''), class: 'ln' }, svg);
    if ((f.R - f.L) / Math.max(1, bs.length) >= 12) bs.forEach(function (b) { s('circle', { cx: x(b.t), cy: y(b.med), r: 3, class: 'dot' }, svg); });
    var top = bs.reduce(function (a, b) { return b.hi >= a.hi ? b : a; });
    this.flag(svg, x(top.t), y(top.hi), '최고 ' + eok(top.hi), f, 'up');
    this.vol(svg, f, x, t0, t1, bs, u);
    this.hover(svg, f, x, bs.map(function (b) {
      return { t: b.t, ys: [y(b.med)], head: b.label, sub: '거래 ' + b.n + '건',
        rows: b.n > 1 ? [['중간값', full(b.med)], ['최고', full(b.hi)], ['최저', full(b.lo)]] : [[null, full(b.med)]] };
    }));
    this.plot.insertBefore(svg, this.tip);
  };

  /* 시안 C: 분기 중간값 비교 (가격 또는 평당가) */
  /* 시안 D: 단위(건별·월·분기)와 보기(가격·평당가)를 따르는 평형별 묶음 */
  Chart.prototype.seriesU = function () {
    var self = this, sp = this.span(), u = this.unit, list = [{ g: this.g, c: SLOTS[0] }].concat(this.cmp || []);
    return list.map(function (it) {
      var py = it.g.py || 1, val = self.mode === 'py' ? function (p) { return p.p / py; } : function (p) { return p.p; };
      var pts = trades(it.g.i).filter(function (p) { return p.t >= sp[0] && p.t <= sp[1]; });
      var bs = u === 'd'
        ? pts.map(function (p) { var v = val(p); return { k: p.t, t: p.t, t0: p.t, t1: p.t, n: 1, med: v, lo: v, hi: v, label: ymd(p.d), p: p }; })
        : buckets(pts, u, val);
      return { g: it.g, c: it.c, name: self.label(it.g), bs: bs };
    });
  };
  Chart.prototype.drawD = function (W, t0, t1, pts) {
    var small = W < 520, u = this.unit, mode = this.mode, ser = this.seriesU(), many = ser.length > 1;
    var Hh = small ? 290 : 320, VH = 64;
    var longest = Math.max.apply(null, ser.map(function (sr) { return sr.name.length; }));
    var f = frame(W, Hh, [48, many ? Math.min(small ? 100 : 130, 14 + longest * 7.6) : 14, 16, 26 + VH + 12]);
    var svg = s('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': this.g.unit + ' ' + this.g.name + ' 가격 흐름과 거래량' + (many ? ', 다른 평형 비교' : '') });
    var main = ser[0].bs, fmtV = mode === 'py' ? function (v) { return '평당 ' + perPy(v); } : full;
    if (main.length) {
      var last = main[main.length - 1];
      this.sum.textContent = pts.length + '건 · ' + (mode === 'py' ? '최근 평당 ' + perPy(last.med) : '최고 ' + eok(Math.max.apply(null, main.map(function (b) { return b.hi; })))) + (main.length > 1 ? ' · 처음 대비 ' + pct(main[0].med, last.med) : '') + (u !== 'd' ? ' (' + (u === 'm' ? '월' : '분기') + ' 중간값)' : '');
    }
    if (pts.length < 2) this.msg.textContent = '이 기간에는 이 평형 거래가 ' + pts.length + '건뿐이에요. 기간을 늘려 보세요.';
    var vals = [];
    ser.forEach(function (sr, k) { sr.bs.forEach(function (b) { vals.push(k ? b.med : b.lo, k ? b.med : b.hi); }); });
    if (!vals.length) { this.plot.insertBefore(svg, this.tip); return; }
    var unit = mode === 'py' ? 1000 : 10000;
    var ticks = yTicks(Math.min.apply(null, vals), Math.max.apply(null, vals), unit);
    var x = scaleX(f, t0, t1), y = scaleY(f, ticks[0], ticks[ticks.length - 1]);
    axes(svg, f, x, y, ticks, xTicks(t0, t1, W), mode === 'py' ? function (v) { return (Math.round(v / 100) / 100) + '억'; } : eokTick);
    // 이 평형: 기간마다 최고~최저 막대(월·분기일 때)
    if (u !== 'd') main.forEach(function (b) {
      var bw = Math.max(3, Math.min(12, (x(b.t1) - x(b.t0)) * 0.55)), y1 = y(b.hi), hh = Math.max(3, y(b.lo) - y1);
      s('rect', { x: x(b.t) - bw / 2, y: y1 - (hh === 3 ? 1.5 : 0), width: bw, height: hh, rx: Math.min(2, bw / 2), class: 'band-d' }, svg);
    });
    // 선: 비교 평형 먼저, 이 평형을 맨 위에
    var ends = [];
    ser.slice().reverse().forEach(function (sr) {
      if (!sr.bs.length) return;
      var g = s('g', { style: '--k:' + sr.c }, svg);
      s('path', { d: sr.bs.map(function (b, k) { return (k ? 'L' : 'M') + x(b.t).toFixed(1) + ',' + y(b.med).toFixed(1); }).join(''), class: 'ln ln-c' + (sr === ser[0] ? '' : ' ln-cmp') }, g);
      if ((f.R - f.L) / Math.max(1, sr.bs.length) >= 12) sr.bs.forEach(function (b) { s('circle', { cx: x(b.t), cy: y(b.med), r: 3, class: 'dot dot-c' }, g); });
      var lb = sr.bs[sr.bs.length - 1]; ends.push({ y: y(lb.med), x: x(lb.t), name: sr.name, c: sr.c });
    });
    if (main.length) {
      var top = main.reduce(function (a, b) { return b.hi >= a.hi ? b : a; });
      this.flag(svg, x(top.t), y(top.hi), '최고 ' + (mode === 'py' ? perPy(top.hi) : eok(top.hi)), f, 'up');
    }
    if (many) {
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 14) ends[k].y = ends[k - 1].y + 14;
      ends.forEach(function (e) {
        s('line', { x1: e.x + 4, x2: f.R + 4, y1: e.y, y2: e.y, class: 'lead', style: '--k:' + e.c }, svg);
        var t = s('text', { x: f.R + 7, y: e.y + 4, class: 'end' }, svg); t.textContent = e.name;
      });
    }
    // 아래 칸: 이 평형 거래량(건별이면 월별 건수)
    var vb = u === 'd' ? buckets(pts, 'm') : main;
    var vtop = f.B + 26, vbot = f.H - 6, mx = Math.max.apply(null, vb.map(function (b) { return b.n; }).concat([1]));
    var l1 = s('text', { x: f.L - 6, y: vtop + 9, 'text-anchor': 'end', class: 'vlab' }, svg); l1.textContent = mx + '건';
    var l2 = s('text', { x: f.L - 6, y: vbot, 'text-anchor': 'end', class: 'vlab' }, svg); l2.textContent = '거래';
    s('line', { x1: f.L, x2: f.R, y1: vbot, y2: vbot, class: 'base' }, svg);
    vb.forEach(function (b) {
      var a = Math.max(x(Math.max(b.t0, t0)), f.L), z = Math.min(x(Math.min(b.t1, t1)), f.R), w = Math.max(2, (z - a) - 2);
      var hg = Math.max(2, (vbot - vtop) * b.n / mx);
      s('rect', { x: (a + z) / 2 - w / 2, y: vbot - hg, width: w, height: hg, rx: Math.min(2, w / 2), class: 'vbar-d' }, svg);
    });
    // 마우스·손가락: 그 시점의 평형별 값
    var at = {}; ser.forEach(function (sr) { sr.bs.forEach(function (b) { (at[b.k] = at[b.k] || { t: b.t, label: b.label }); }); });
    var stops = Object.keys(at).map(Number).sort(function (a, b) { return a - b; }).map(function (key) {
      var rows = [], ys = [], sub = '';
      ser.forEach(function (sr, k) {
        var b = sr.bs.filter(function (bb) { return bb.k === key; })[0];
        if (!b) { if (many) rows.push([sr.name, '거래 없음', sr.c]); return; }
        ys.push(y(b.med));
        rows.push([many ? sr.name : (u === 'd' ? null : '중간값'), fmtV(b.med) + (u !== 'd' ? ' · ' + b.n + '건' : ''), many ? sr.c : null]);
        if (!k && u !== 'd' && b.n > 1) sub = (many ? sr.name + ' ' : '') + '최고 ' + fmtV(b.hi) + ' · 최저 ' + fmtV(b.lo);
        if (!k && u === 'd' && b.p) sub = [b.p.fl !== '' ? b.p.fl + '층' : '', b.p.dong ? b.p.dong + '동' : '', b.p.D ? '직거래' : ''].filter(Boolean).join(' · ');
      });
      return { t: at[key].t, ys: ys, head: at[key].label, rows: rows, sub: sub };
    });
    this.hover(svg, f, x, stops);
    this.plot.insertBefore(svg, this.tip);
  };

  Chart.prototype.series = function () {
    var self = this, sp = this.span(), list = [{ g: this.g, c: SLOTS[0] }].concat(this.cmp || []);
    return list.map(function (it) {
      var py = it.g.py || 1;
      var pts = trades(it.g.i).filter(function (p) { return p.t >= sp[0] && p.t <= sp[1]; });
      return { g: it.g, c: it.c, name: self.label(it.g), bs: buckets(pts, 'q', self.mode === 'py' ? function (p) { return p.p / py; } : null) };
    });
  };
  Chart.prototype.drawC = function (W, t0, t1) {
    var small = W < 520, Hh = small ? 250 : 280, ser = this.series(), mode = this.mode;
    var f = frame(W, Hh, [48, small ? 62 : 86, 16, 26]);
    var svg = s('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': '평형 비교 그래프' });
    var vals = []; ser.forEach(function (sr) { sr.bs.forEach(function (b) { vals.push(b.med); }); });
    var main = ser[0].bs;
    this.sum.textContent = main.length ? '분기 중간값 · ' + (mode === 'py' ? '평당 ' : '') + (mode === 'py' ? perPy(main[main.length - 1].med) : eok(main[main.length - 1].med)) + ' (최근 분기)' : '이 기간 거래 없음';
    if (!vals.length) { this.msg.textContent = '이 기간에는 거래가 없어요. 기간을 늘려 보세요.'; this.plot.insertBefore(svg, this.tip); return; }
    var unit = mode === 'py' ? 1000 : 10000;
    var ticks = yTicks(Math.min.apply(null, vals), Math.max.apply(null, vals), unit);
    var x = scaleX(f, t0, t1), y = scaleY(f, ticks[0], ticks[ticks.length - 1]);
    axes(svg, f, x, y, ticks, xTicks(t0, t1, W), mode === 'py' ? function (v) { return (Math.round(v / 100) / 100) + '억'; } : eokTick);
    var ends = [];
    ser.slice().reverse().forEach(function (sr) {
      if (!sr.bs.length) return;
      var g = s('g', { style: '--k:' + sr.c }, svg);
      s('path', { d: sr.bs.map(function (b, k) { return (k ? 'L' : 'M') + x(b.t).toFixed(1) + ',' + y(b.med).toFixed(1); }).join(''), class: 'ln ln-c' }, g);
      if ((f.R - f.L) / Math.max(1, sr.bs.length) >= 12) sr.bs.forEach(function (b) { s('circle', { cx: x(b.t), cy: y(b.med), r: 3, class: 'dot dot-c' }, g); });
      var lb = sr.bs[sr.bs.length - 1]; ends.push({ y: y(lb.med), x: x(lb.t), name: sr.name, c: sr.c });
    });
    // 선 끝 이름표: 겹치지 않게 위아래로 밀기
    ends.sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 14) ends[k].y = ends[k - 1].y + 14;
    ends.forEach(function (e) {
      s('line', { x1: e.x + 4, x2: f.R + 4, y1: e.y, y2: e.y, class: 'lead', style: '--k:' + e.c }, svg);
      var t = s('text', { x: f.R + 7, y: e.y + 4, class: 'end' }, svg); t.textContent = e.name;
    });
    // 마우스·손가락: 분기마다 세 평형 값을 한 번에
    var keys = {}; ser.forEach(function (sr) { sr.bs.forEach(function (b) { keys[b.k] = b; }); });
    var stops = Object.keys(keys).map(Number).sort(function (a, b) { return a - b; }).map(function (k) {
      var b0 = keys[k];
      var rows = ser.map(function (sr) { var b = sr.bs.filter(function (bb) { return bb.k === k; })[0]; return [sr.name, b ? (mode === 'py' ? '평당 ' + perPy(b.med) : full(b.med)) + ' · ' + b.n + '건' : '거래 없음', sr.c]; });
      var ys = ser.map(function (sr) { var b = sr.bs.filter(function (bb) { return bb.k === k; })[0]; return b ? y(b.med) : null; }).filter(function (v) { return v != null; });
      return { t: b0.t, ys: ys, head: b0.label + ' 중간값', rows: rows };
    });
    this.hover(svg, f, x, stops);
    this.plot.insertBefore(svg, this.tip);
  };

  /* 십자선 + 설명 상자: 가장 가까운 거래(또는 기간)에 붙는다. 손가락으로 끌어도 된다. */
  Chart.prototype.hover = function (svg, f, x, stops) {
    if (!stops.length) return;
    var self = this, cross = s('line', { y1: f.T, y2: f.B, class: 'cross' }, svg), ring = s('g', {}, svg);
    cross.style.display = 'none';
    var hit = s('rect', { x: f.L - 8, y: 0, width: f.R - f.L + 16, height: f.H, fill: 'transparent', tabindex: 0, 'aria-label': '그래프 값 살펴보기(좌우 방향키)' }, svg);
    var cur = stops.length - 1;
    function show(k) {
      cur = k; var st = stops[k], xx = x(st.t);
      cross.setAttribute('x1', xx); cross.setAttribute('x2', xx); cross.style.display = '';
      while (ring.firstChild) ring.removeChild(ring.firstChild);
      st.ys.forEach(function (yy) { s('circle', { cx: xx, cy: yy, r: 6, class: 'ring' }, ring); });
      var tip = self.tip; tip.textContent = '';
      tip.appendChild(h('div', 'tt-h', st.head));
      st.rows.forEach(function (r) {
        var row = h('div', 'tt-r');
        if (r[2]) { var k2 = h('span', 'line-key'); k2.style.setProperty('--k', r[2]); row.appendChild(k2); }
        row.appendChild(h('b', null, r[1]));
        if (r[0]) row.appendChild(h('span', 'tt-n', r[0]));
        tip.appendChild(row);
      });
      if (st.sub) tip.appendChild(h('div', 'tt-s', st.sub));
      tip.hidden = false;
      var pw = self.plot.clientWidth, tw = tip.offsetWidth;
      tip.style.left = Math.min(Math.max(xx + 12, 0), pw - tw - 2) + (xx + 12 + tw > pw ? -0 : 0) + 'px';
      if (xx + 12 + tw > pw) tip.style.left = Math.max(0, xx - tw - 12) + 'px';
      tip.style.top = Math.max(0, f.T - 6) + 'px';
    }
    function near(px) {
      var r = svg.getBoundingClientRect(), mx = px - r.left, best = 0, bd = 1e9;
      stops.forEach(function (st, k) { var dd = Math.abs(x(st.t) - mx); if (dd < bd) { bd = dd; best = k; } });
      return best;
    }
    hit.addEventListener('pointermove', function (e) { show(near(e.clientX)); });
    hit.addEventListener('pointerdown', function (e) { show(near(e.clientX)); });
    hit.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { cross.style.display = 'none'; self.tip.hidden = true; while (ring.firstChild) ring.removeChild(ring.firstChild); } });
    hit.addEventListener('focus', function () { show(cur); });
    hit.addEventListener('blur', function () { cross.style.display = 'none'; self.tip.hidden = true; });
    hit.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && cur > 0) { show(cur - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight' && cur < stops.length - 1) { show(cur + 1); e.preventDefault(); }
    });
  };

  /* 표로 보기: 그래프에 그려진 값 그대로 */
  Chart.prototype.table = function () {
    var self = this, sp = this.span(), wrap = this.tbl; wrap.textContent = '';
    var tb = h('table', 'trades'), thead = h('thead'), tr = h('tr'), tbody = h('tbody');
    function th(t) { var e = h('th', null, t); e.setAttribute('scope', 'col'); tr.appendChild(e); }
    if (VAR === 'd') {
      var sd = this.seriesU(), u = this.unit, fv = this.mode === 'py' ? perPy : full;
      th(u === 'd' ? '계약일' : u === 'm' ? '월' : '분기');
      th(sd[0].name + (u === 'd' ? '' : ' 중간값'));
      if (u !== 'd') { th('최고'); th('최저'); th('거래'); }
      sd.slice(1).forEach(function (sr) { th(sr.name); });
      var keysD = {}; sd.forEach(function (sr) { sr.bs.forEach(function (b) { keysD[b.k] = b.label; }); });
      Object.keys(keysD).map(Number).sort(function (a, b) { return b - a; }).forEach(function (k) {
        var r = h('tr'); r.appendChild(h('td', null, keysD[k]));
        var m = sd[0].bs.filter(function (bb) { return bb.k === k; })[0];
        r.appendChild(h('td', null, m ? fv(m.med) : ''));
        if (u !== 'd') { r.appendChild(h('td', null, m ? fv(m.hi) : '')); r.appendChild(h('td', null, m ? fv(m.lo) : '')); r.appendChild(h('td', null, m ? m.n + '건' : '')); }
        sd.slice(1).forEach(function (sr) { var b = sr.bs.filter(function (bb) { return bb.k === k; })[0]; r.appendChild(h('td', null, b ? fv(b.med) + (u !== 'd' ? ' (' + b.n + '건)' : '') : '')); });
        tbody.appendChild(r);
      });
    } else if (VAR === 'c') {
      var ser = this.series(); th('분기');
      ser.forEach(function (sr) { th(sr.name); });
      var keys = {}; ser.forEach(function (sr) { sr.bs.forEach(function (b) { keys[b.k] = b.label; }); });
      Object.keys(keys).map(Number).sort(function (a, b) { return b - a; }).forEach(function (k) {
        var r = h('tr'); r.appendChild(h('td', null, keys[k]));
        ser.forEach(function (sr) { var b = sr.bs.filter(function (bb) { return bb.k === k; })[0]; r.appendChild(h('td', null, b ? (self.mode === 'py' ? perPy(b.med) : full(b.med)) + ' (' + b.n + '건)' : '')); });
        tbody.appendChild(r);
      });
    } else {
      var pts = trades(this.g.i).filter(function (p) { return p.t >= sp[0] && p.t <= sp[1]; });
      if (VAR === 'b' && this.unit !== 'd') {
        ['기간', '중간값', '최고', '최저', '거래'].forEach(th);
        buckets(pts, this.unit).reverse().forEach(function (b) {
          var r = h('tr'); [b.label, full(b.med), full(b.hi), full(b.lo), b.n + '건'].forEach(function (v) { r.appendChild(h('td', null, v)); }); tbody.appendChild(r);
        });
      } else {
        ['계약일', '금액', '층', '동'].forEach(th);
        pts.slice().reverse().forEach(function (p) {
          var r = h('tr'); [ymd(p.d), full(p.p) + (p.D ? ' (직거래)' : ''), p.fl !== '' ? p.fl + '층' : '', p.dong ? p.dong + '동' : ''].forEach(function (v) { r.appendChild(h('td', null, v)); }); tbody.appendChild(r);
        });
      }
    }
    thead.appendChild(tr); tb.appendChild(thead); tb.appendChild(tbody); wrap.appendChild(tb);
  };

  /* 평형 줄에 붙이기: 처음 펼칠 때 그린다 */
  window.PROTO = {
    variant: VAR,
    mount: function (body, g, details) {
      var made = null;
      function go() { if (!details.open) return; if (!made) made = new Chart(body, G[g.i]); made.draw(); }
      details.addEventListener('toggle', go);
      if (details.open) go();
    }
  };
})();
