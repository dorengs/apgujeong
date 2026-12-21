/* 실거래 전광판 — 평형별 가격 흐름 그래프(실거래 점 + 추세선). 평형을 펼치면 최근 거래 아래에 나온다.
   점   = 실거래 한 건
   선   = 그 거래 앞뒤 3개월 거래의 중간값(추세). 6개월 넘게 거래가 없던 구간은 점선으로 잇는다.
   고리 = 기간 최고가, 진한 점 = 직전(가장 최근) 거래. 둘 다 금액을 적는다.
   회색 빈 점 = 직거래이거나 주변 시세(앞뒤 1년 중간값)의 60%에 못 미치는 거래. 선·축·요약 계산에서 뺀다.
   바탕에는 '연세부동산중개법인(주)' 워터마크를 흐리게 깐다(무단 도용 방지).
   아래 막대 = 거래 수. 신고 기한(30일)이 안 지난 기간은 빗금.
   자료: hist.js(평형별 전체 거래, 평형을 처음 펼칠 때 받음) · data.js(평형 목록·기준 시각) */
(function () {
  'use strict';
  var D = window.APG;
  if (!D || !D.cfg) return;

  var DAY = 864e5, HALF = 91 * DAY, GAP = 183 * DAY, LOW = 0.6, FRESH = 30 * DAY;
  var END = Date.UTC(+D.asOf.slice(0, 4), +D.asOf.slice(5, 7) - 1, +D.asOf.slice(8, 10));
  var NS = 'http://www.w3.org/2000/svg';
  var RANGES = [['6개월', 6], ['1년', 12], ['3년', 36], ['5년', 60], ['10년', 120], ['전체', 0]];
  var SLOTS = ['var(--s1)', 'var(--s2)', 'var(--s3)'];
  var WATERMARK = '연세부동산중개법인(주)';
  var H = null, uid = 0, byKeyboard = false;
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key.indexOf('Arrow') === 0) byKeyboard = true; }, true);
  document.addEventListener('pointerdown', function () { byKeyboard = false; }, true);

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
  function ym(t) { var x = new Date(t); return String(x.getUTCFullYear()).slice(2) + '년 ' + (x.getUTCMonth() + 1) + '월'; }
  function eok(p) { return (Math.round(p / 1000) / 10) + '억'; }
  function full(p) { p = Math.round(p); var e = Math.floor(p / 10000), r = p % 10000; return (e ? e + '억' : '') + (r ? (e ? ' ' : '') + r.toLocaleString('ko-KR') + (e ? '' : '만') : ''); }
  function perPy(v) { return (Math.round(v / 100) / 100) + '억'; }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
  function pctText(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%'; }

  /* 거래: 금액,계약일,층,동,표시(D 직거래 · H 당시 신고가). 추세에서 뺄 거래에는 ex 에 이유를 적는다. */
  var cache = {}, tcache = {};
  function trades(i) {
    if (cache[i]) return cache[i];
    var str = (H && H.h && H.h[i]) || '';
    var a = str ? str.split(';').map(function (x) {
      var f = x.split(','), fl = f[4] || '';
      return { p: +f[0], d: f[1], t: ms(f[1]), fl: f[2], dong: f[3], D: fl.indexOf('D') >= 0, H: fl.indexOf('H') >= 0, ex: '' };
    }) : [];
    a.forEach(function (p) {
      if (p.D) { p.ex = '직거래'; return; }
      var peers = [];
      a.forEach(function (q) { if (q !== p && !q.D && Math.abs(q.t - p.t) <= 365 * DAY) peers.push(q.p); });
      if (peers.length >= 3 && p.p < median(peers) * LOW) p.ex = '주변 시세의 60% 미만';
    });
    return (cache[i] = a);
  }
  /* 추세: 거래가 있던 날마다 앞뒤 3개월 거래의 중간값 */
  function trend(i) {
    if (tcache[i]) return tcache[i];
    var v = trades(i).filter(function (p) { return !p.ex; }), out = [], lo = 0, hi = 0;
    for (var k = 0; k < v.length; k++) {
      if (k && v[k].t === v[k - 1].t) continue;
      var t = v[k].t;
      while (v[lo].t < t - HALF) lo++;
      while (hi < v.length && v[hi].t <= t + HALF) hi++;
      out.push({ t: t, v: median(v.slice(lo, hi).map(function (p) { return p.p; })), n: hi - lo });
    }
    return (tcache[i] = out);
  }
  /* 그 시점의 추세값: 6개월 안에 거래가 있었을 때만 */
  function trendAt(i, t) {
    var tr = trend(i), hit = null;
    for (var k = 0; k < tr.length && tr[k].t <= t; k++) hit = tr[k];
    return hit && t - hit.t <= GAP ? hit : null;
  }

  /* 눈금 */
  function yTicks(lo, hi, unit) {
    var span = Math.max(hi - lo, unit * 0.5), steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];
    var st = unit;
    for (var k = 0; k < steps.length; k++) { st = steps[k] * unit; if (span / st <= 6) break; }
    var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
    if (a === b) { a -= st; b += st; }
    for (var v = a; v <= b + st / 2; v += st) out.push(Math.round(v * 1000) / 1000);
    return out;
  }
  function xTicks(t0, t1, px) {
    var months = (t1 - t0) / (30.44 * DAY), out = [], d = new Date(t0), y = d.getUTCFullYear(), m = d.getUTCMonth();
    if (months <= 15) {
      var every = months <= 7 ? 1 : 3;
      for (var t = Date.UTC(y, m + 1, 1); t <= t1; ) { var dd = new Date(t); if (dd.getUTCMonth() % every === 0) out.push({ t: t, l: (dd.getUTCMonth() === 0 ? String(dd.getUTCFullYear()).slice(2) + '.' : '') + (dd.getUTCMonth() + 1) + '월' }); t = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + 1, 1); }
    } else {
      var years = months / 12, room = px / 46, ev = [1, 2, 5, 10].filter(function (e) { return years / e <= room; })[0] || 10;
      for (var yy = y + 1; Date.UTC(yy, 0, 1) <= t1; yy++) if (yy % ev === 0) out.push({ t: Date.UTC(yy, 0, 1), l: String(yy) });
    }
    return out;
  }
  /* 거래량 막대의 묶음: 기간이 길수록 크게 */
  function volUnit(t0, t1) { var m = (t1 - t0) / (30.44 * DAY); return m <= 72 ? 'm' : m <= 132 ? 'q' : 'y'; }
  function volKey(t, u) { var d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(); return u === 'm' ? y * 12 + m : u === 'q' ? y * 4 + Math.floor(m / 3) : y; }
  function volSpan(k, u) {
    if (u === 'm') return [Date.UTC(Math.floor(k / 12), k % 12, 1), Date.UTC(Math.floor(k / 12), k % 12 + 1, 1)];
    if (u === 'q') return [Date.UTC(Math.floor(k / 4), (k % 4) * 3, 1), Date.UTC(Math.floor(k / 4), (k % 4) * 3 + 3, 1)];
    return [Date.UTC(k, 0, 1), Date.UTC(k + 1, 0, 1)];
  }
  var VOLNAME = { m: '월별', q: '분기별', y: '연도별' };

  /* ── 그래프 한 개 ── */
  function Chart(body, g) {
    var self = this;
    this.g = g; this.mode = 'price'; this.cmp = [];
    /* 거래가 드문 평형은 5건 이상 보이는 기간으로 연다 */
    var okAll = trades(g.i).filter(function (p) { return !p.ex; });
    function count(k) { var m = RANGES[k][1], t0 = m ? back(END, m) : -Infinity; return okAll.filter(function (p) { return p.t >= t0; }).length; }
    var pick = 3; [3, 4, 5].some(function (k) { pick = k; return count(k) >= 5; });
    this.range = pick;
    this.note = pick !== 3 ? (count(3) ? '최근 5년 거래가 ' + count(3) + '건뿐이라 ' : '최근 5년 거래가 없어 ') + (pick === 5 ? '전체 기간' : '10년') + '으로 열었어요.' : '';

    var box = this.box = h('div', 'ch ch-e');
    var head = h('div', 'ch-head');
    head.appendChild(h('b', 'ch-title', '가격 흐름'));
    this.now = h('div', 'ch-now'); head.appendChild(this.now);
    this.stats = h('div', 'ch-stats'); head.appendChild(this.stats);
    box.appendChild(head);

    var ctl = h('div', 'ch-ctl'); box.appendChild(ctl);
    var all = trades(g.i);
    this.seg(ctl, RANGES.map(function (r, k) {
      var t0 = r[1] ? back(END, r[1]) : -Infinity;
      return [r[0], k, !all.some(function (p) { return p.t >= t0; })];
    }), 'range', '기간');
    this.seg(ctl, [['가격', 'price'], ['평당가', 'py']], 'mode', '보기');
    this.msg = h('p', 'ch-msg'); box.appendChild(this.msg);
    this.chips = h('div', 'ch-chips'); box.appendChild(this.chips); this.makeChips();

    this.read = h('div', 'ch-read'); this.read.setAttribute('aria-live', 'polite'); box.appendChild(this.read);
    this.plot = h('div', 'ch-plot');
    this.tip = h('div', 'ch-tip'); this.tip.hidden = true; this.plot.appendChild(this.tip);
    box.appendChild(this.plot);
    this.leg = h('div', 'ch-leg'); box.appendChild(this.leg);
    var tv = h('details', 'ch-tbl'); tv.appendChild(h('summary', null, '표로 보기(월별)'));
    this.tbl = h('div', 't-wrap'); tv.appendChild(this.tbl); box.appendChild(tv);
    tv.addEventListener('toggle', function () { if (tv.open) self.table(); });
    body.appendChild(box);
    if (window.ResizeObserver) { var w0 = 0; new ResizeObserver(function () { var w = self.plot.clientWidth; if (w && Math.abs(w - w0) > 4) { w0 = w; self.draw(); } }).observe(this.plot); }
  }
  Chart.prototype.seg = function (parent, items, key, label) {
    var self = this, wrap = h('div', 'seg'); wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', label);
    items.forEach(function (it) {
      var b = h('button', null, it[0]); b.type = 'button';
      b.setAttribute('aria-pressed', String(self[key] === it[1]));
      if (it[2]) { b.disabled = true; b.title = '이 기간에는 거래가 없습니다'; }
      b.addEventListener('click', function () {
        self[key] = it[1]; if (key === 'range') self.note = '';
        wrap.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        self.draw(); if (self.box.querySelector('.ch-tbl').open) self.table();
      });
      wrap.appendChild(b);
    });
    parent.appendChild(wrap);
  };
  Chart.prototype.label = function (x) { return x.unit === this.g.unit ? x.name : x.unit + ' ' + x.name; };
  /* 비교할 평형(최대 2개): 같은 단지의 가까운 평형 4개 + 다른 단지의 비슷한 평형 2개. 켠 칩은 맨 앞으로 옮긴다. */
  Chart.prototype.makeChips = function () {
    var g = this.g, self = this;
    var same = G.filter(function (x) { return x.unit === g.unit && x.i !== g.i && trades(x.i).length; })
      .sort(function (a, b) { return Math.abs(a.py - g.py) - Math.abs(b.py - g.py); }).slice(0, 4)
      .sort(function (a, b) { return a.py - b.py; });
    var near = G.filter(function (x) { return x.unit !== g.unit && Math.abs(x.py - g.py) <= 6 && trades(x.i).length >= 8; })
      .sort(function (a, b) { return (a.zone !== g.zone) - (b.zone !== g.zone) || Math.abs(a.py - g.py) - Math.abs(b.py - g.py); }).slice(0, 2);
    var cands = same.concat(near);
    if (!cands.length) { this.chips.hidden = true; return; }
    this.chips.appendChild(h('span', 'ch-chips-lab', '비교'));
    var me = h('span', 'cmp me'); var mk = h('i', 'chip-key'); mk.style.setProperty('--k', SLOTS[0]); me.appendChild(mk); me.appendChild(document.createTextNode(g.name));
    this.chips.appendChild(me);
    var btns = [];
    function order() {
      var on = self.cmp.map(function (c) { return c.g; });
      btns.slice().sort(function (a, b) {
        var ia = on.indexOf(a._g), ib = on.indexOf(b._g);
        return (ia < 0) - (ib < 0) || (ia < 0 ? cands.indexOf(a._g) - cands.indexOf(b._g) : ia - ib);
      }).forEach(function (b) { self.chips.appendChild(b); });
      self.chips.scrollLeft = 0;
    }
    cands.forEach(function (x) {
      var b = h('button', 'cmp'); b.type = 'button'; b._g = x;
      var k = h('i', 'chip-key'); b.appendChild(k); b.appendChild(document.createTextNode(self.label(x)));
      b._sync = function () { var on = self.cmp.filter(function (c) { return c.g === x; })[0]; b.setAttribute('aria-pressed', String(!!on)); k.style.setProperty('--k', on ? on.c : 'transparent'); };
      b.addEventListener('click', function () {
        var on = self.cmp.filter(function (c) { return c.g === x; })[0];
        if (on) self.cmp = self.cmp.filter(function (c) { return c !== on; });
        else {
          if (self.cmp.length >= 2) self.cmp.shift();           /* 세 번째를 켜면 먼저 켠 것을 끈다 */
          var used = self.cmp.map(function (c) { return c.c; });
          self.cmp.push({ g: x, c: SLOTS.slice(1).filter(function (c) { return used.indexOf(c) < 0; })[0] });
        }
        btns.forEach(function (bb) { bb._sync(); });
        order(); self.draw(); if (self.box.querySelector('.ch-tbl').open) self.table();
      });
      b._sync(); btns.push(b); self.chips.appendChild(b);
    });
  };
  Chart.prototype.span = function () {
    var all = trades(this.g.i), m = RANGES[this.range][1];
    var t0 = m ? back(END, m) : (all.length ? Date.UTC(new Date(all[0].t).getUTCFullYear(), 0, 1) : back(END, 12));
    return [t0, END];
  };

  /* 맨 위 요약: 최근 실거래 · 기간 변화 · 기간 최고 대비 */
  Chart.prototype.headline = function (ok, inR, tr, k) {
    var mode = this.mode, now = this.now, st = this.stats;
    now.textContent = ''; st.textContent = '';
    if (!ok.length) { now.appendChild(h('span', 'ch-cap', '이 기간에는 추세에 넣을 거래가 없습니다')); return; }
    var last = ok[ok.length - 1], top = ok.reduce(function (a, b) { return b.p >= a.p ? b : a; });
    var w = h('span', 'won won-lg');
    if (mode === 'py') { w.appendChild(h('i', 'pre', '평당 ')); w.appendChild(h('b', null, String(Math.round(last.p / k / 100) / 100))); w.appendChild(h('i', null, '억')); }
    else {
      var e = Math.floor(last.p / 10000), r = last.p % 10000;
      if (e) { w.appendChild(h('b', null, String(e))); w.appendChild(h('i', null, '억')); }
      if (r) w.appendChild(h('small', null, r.toLocaleString('ko-KR') + (e ? '' : '만')));
    }
    now.appendChild(w);
    now.appendChild(h('span', 'ch-cap', '최근 실거래 · ' + ymd(last.d) + (last.fl !== '' ? ' · ' + last.fl + '층' : '') + (last.dong ? ' · ' + last.dong + '동' : '')));
    function stat(cls, strong, rest, title) { var e2 = h('span', 'st' + (cls ? ' ' + cls : '')); e2.appendChild(h('b', null, strong)); if (rest) e2.appendChild(h('i', null, rest)); if (title) e2.title = title; st.appendChild(e2); }
    if (tr.length > 1) {
      var a = tr[0], b = tr[tr.length - 1], v = (b.v / a.v - 1) * 100;
      stat(v > 0 ? 'up' : v < 0 ? 'down' : '', (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + pctText(v), ym(a.t) + ' 대비',
        '앞뒤 3개월 거래의 중간값으로 비교: ' + ym(a.t) + ' ' + eok(a.v) + ' → ' + ym(b.t) + ' ' + eok(b.v));
    }
    if (top === last) stat('', '기간 최고가', '');
    else stat('', pctText((last.p / top.p - 1) * 100), '기간 최고 ' + eok(top.p) + ' 대비');
    stat('', inR.length + '건', inR.length > ok.length ? '(추세에서 뺀 ' + (inR.length - ok.length) + '건 포함)' : '');
  };

  /* 그리기 */
  Chart.prototype.draw = function () {
    var W = this.plot.clientWidth; if (!W) return;
    var self = this, g = this.g, mode = this.mode, small = W < 520;
    var sp = this.span(), t0 = sp[0], t1 = sp[1] + (sp[1] - sp[0]) * 0.012;
    var k = mode === 'py' ? (g.py || 1) : 1;
    var short = mode === 'py' ? perPy : full;
    var inR = trades(g.i).filter(function (p) { return p.t >= t0 && p.t <= t1; });
    var ok = inR.filter(function (p) { return !p.ex; }), exs = inR.filter(function (p) { return p.ex; });
    function clip(i, kk) {          /* 보이는 구간의 추세 꼭짓점 + 왼쪽 밖 하나(선이 가장자리에서 끊기지 않게) */
      var tr = trend(i), out = [], prev = null;
      tr.forEach(function (v) { if (v.t < t0) prev = v; else if (v.t <= t1) out.push(v); });
      return { inside: out.map(function (v) { return { t: v.t, v: v.v / kk }; }), before: prev ? { t: prev.t, v: prev.v / kk } : null };
    }
    var ser = [{ g: g, c: SLOTS[0], name: this.label(g), k: k }].concat(this.cmp.map(function (c) { return { g: c.g, c: c.c, name: self.label(c.g), k: mode === 'py' ? (c.g.py || 1) : 1 }; }));
    ser.forEach(function (sr) { sr.tr = clip(sr.g.i, sr.k); });
    var many = ser.length > 1;

    var old = this.plot.querySelector('svg'); if (old) old.remove();
    this.tip.hidden = true; this.read.hidden = !small; this.idle();
    this.read.style.minHeight = (12 + 18.2 * (this.cmp.length > 1 ? 3 : 2)).toFixed(0) + 'px';
    this.msg.textContent = this.note;
    this.headline(ok, inR, ser[0].tr.inside.map(function (v) { return { t: v.t, v: v.v * k }; }), k);
    this.leg.textContent = '';
    if (!inR.length) { this.msg.textContent = '이 기간에는 거래가 없습니다. 기간을 늘려 보세요.'; return; }

    var vu = volUnit(sp[0], sp[1]), vmap = {}, vkeys = [];
    inR.forEach(function (p) { var vk = volKey(p.t, vu); if (!vmap[vk]) { vmap[vk] = 0; vkeys.push(vk); } vmap[vk]++; });
    var vmax = Math.max.apply(null, vkeys.map(function (vk) { return vmap[vk]; }).concat([0]));
    var showVol = inR.length >= 5 && vmax >= 2, VH = 50;
    var Hh = (small ? 226 : 262) + (showVol ? VH + 16 : 0);
    var longest = Math.max.apply(null, ser.map(function (sr) { return sr.name.length; }));
    var f = { W: W, H: Hh, L: 44, R: W - (many && !small ? Math.min(130, 16 + longest * 7.6) : 12), T: 24, B: Hh - 26 - (showVol ? VH + 16 : 0) };
    var id = 'che' + (++uid);
    var svg = s('svg', { width: W, height: Hh, viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': g.unit + ' ' + g.name + ' 실거래와 추세' + (many ? ', 다른 평형 비교' : '') });
    var defs = s('defs', {}, svg);
    s('rect', { x: f.L - 5, y: 0, width: f.R - f.L + 10, height: f.B + 1 }, s('clipPath', { id: id + 'c' }, defs));
    var pat = s('pattern', { id: id + 'h', patternUnits: 'userSpaceOnUse', width: 5, height: 5, patternTransform: 'rotate(45)' }, defs);
    s('rect', { width: 5, height: 5, class: 'hatch-bg' }, pat); s('line', { x1: 1, y1: 0, x2: 1, y2: 5, class: 'hatch-ln' }, pat);

    /* 축: 추세에 넣는 거래와 비교 평형의 추세값 기준(뺀 거래는 축을 넓히지 않는다) */
    var vals = (ok.length ? ok : exs).map(function (p) { return p.p / k; });
    ser.slice(1).forEach(function (sr) { sr.tr.inside.forEach(function (v) { vals.push(v.v); }); });
    var unit = mode === 'py' ? 1000 : 10000;
    var ticks = yTicks(Math.min.apply(null, vals), Math.max.apply(null, vals), unit), ylo = ticks[0], yhi = ticks[ticks.length - 1];
    function x(t) { return f.L + (t - t0) / (t1 - t0 || 1) * (f.R - f.L); }
    function y(v) { return f.B - (v - ylo) / (yhi - ylo || 1) * (f.B - f.T); }
    var ax = s('g', { class: 'ax' }, svg);
    ticks.forEach(function (v) {
      s('line', { x1: f.L, x2: f.R, y1: y(v), y2: y(v), class: 'grid' }, ax);
      var t = s('text', { x: f.L - 6, y: y(v) + 4, 'text-anchor': 'end' }, ax);
      t.textContent = mode === 'py' ? (Math.round(v / 100) / 100) + '억' : (Math.round(v / 1000) / 10) + '억';
    });
    s('line', { x1: f.L, x2: f.R, y1: f.B, y2: f.B, class: 'base' }, ax);
    xTicks(t0, sp[1], f.R - f.L).forEach(function (tk) {
      var xx = x(tk.t); if (xx < f.L + 2 || xx > f.R - 2) return;
      s('line', { x1: xx, x2: xx, y1: f.B, y2: f.B + 4, class: 'tick' }, ax);
      var t = s('text', { x: xx, y: f.B + 17, 'text-anchor': 'middle' }, ax); t.textContent = tk.l;
    });

    /* 워터마크: 화면을 갈무리해 가져가도 출처가 남게 그래프 바탕에 흐리게 깐다. 넓은 화면에서는 잘라 내기 어렵게 여러 번. */
    var pw = f.R - f.L, wmSize = Math.max(15, Math.min(30, pw / 11.5)), wmN = Math.max(1, Math.floor(pw / (wmSize * 13.5)));
    var wmG = s('g', { class: 'wm', 'aria-hidden': 'true' }, svg);
    for (var wi = 0; wi < wmN; wi++) {
      var wt = s('text', { x: f.L + pw * (wi + 0.5) / wmN, y: (f.T + f.B) / 2 + wmSize * 0.35, 'text-anchor': 'middle', 'font-size': wmSize.toFixed(1) }, wmG);
      wt.textContent = WATERMARK;
    }
    var marks = s('g', { 'clip-path': 'url(#' + id + 'c)' }, svg);
    var hasGap = false, ends = [];
    function drawTrend(sr, main) {
      var pts = (sr.tr.before ? [sr.tr.before] : []).concat(sr.tr.inside);
      if (!sr.tr.inside.length) return;
      var gg = s('g', { style: '--k:' + sr.c }, marks), solid = '', gap = '', pen = false;
      pts.forEach(function (v, n) {
        var xy = x(v.t).toFixed(1) + ',' + y(v.v).toFixed(1);
        if (n && v.t - pts[n - 1].t > GAP) {
          gap += 'M' + x(pts[n - 1].t).toFixed(1) + ',' + y(pts[n - 1].v).toFixed(1) + 'L' + xy; pen = false;
          if (v.t >= t0) hasGap = true;
        }
        solid += (pen ? 'L' : 'M') + xy; pen = true;
      });
      if (gap) s('path', { d: gap, class: 'tr-gap' }, gg);
      s('path', { d: solid, class: 'tr' + (main ? '' : ' tr-cmp') }, gg);
      /* 비교 평형은 점이 없으니, 거래가 드물면 꼭짓점을 작게 찍어 준다 */
      if (!main && sr.tr.inside.length <= 24) sr.tr.inside.forEach(function (v) { s('circle', { cx: x(v.t), cy: y(v.v), r: 2.6, class: 'cv' }, gg); });
      var lb = sr.tr.inside[sr.tr.inside.length - 1]; ends.push({ y: y(lb.v), x: x(lb.t), name: sr.name, c: sr.c });
    }
    ser.slice(1).reverse().forEach(function (sr) { drawTrend(sr, false); });

    /* 이 평형: 실거래 점 → 추세선 → 뺀 거래 */
    var r0 = ok.length > 250 ? 2.1 : small ? 2.6 : 3;
    ok.forEach(function (p) { p._x = x(p.t); p._y = y(p.p / k); s('circle', { cx: p._x.toFixed(1), cy: p._y.toFixed(1), r: r0, class: 'pt' }, marks); });
    drawTrend(ser[0], true);
    exs.forEach(function (p) {
      var v = p.p / k; p._x = x(p.t);
      if (v >= ylo && v <= yhi) { p._y = y(v); s('circle', { cx: p._x.toFixed(1), cy: p._y.toFixed(1), r: 3.2, class: 'pt-x' }, marks); }
      else { p._y = f.B - 6; s('path', { d: 'M' + (p._x - 4.5) + ',' + (f.B - 10) + 'h9l-4.5,8z', class: 'pt-x' }, marks); }   /* 축 아래로 벗어난 값: 바닥에 ▽ */
    });

    /* 최고가와 최근 거래 표시 */
    if (ok.length) {
      var top = ok.reduce(function (a, b) { return b.p >= a.p ? b : a; }), last = ok[ok.length - 1];
      var amount = function (p) { return mode === 'py' ? perPy(p.p / k) : eok(p.p); };
      /* 글자 자리: 점 위(up)·아래(down)·왼쪽(left). 그래프 밖으로 나가지 않게 맞춘다. */
      var place = function (text, px, py, side) {
        var tw = text.length * 7.4 + 6;
        if (side === 'left') return { text: text, x: px - 9, y: py + 4, anchor: 'end', a: px - 9 - tw, b: px - 9, t: py - 8, u: py + 7 };
        var tx = Math.min(Math.max(px, f.L + tw / 2), f.R - tw / 2), ty = side === 'down' ? py + 18 : Math.max(11, py - 10);
        return { text: text, x: tx, y: ty, anchor: 'middle', a: tx - tw / 2, b: tx + tw / 2, t: ty - 11, u: ty + 3 };
      };
      var put = function (o) { var e = s('text', { x: o.x, y: o.y, 'text-anchor': o.anchor, class: 'flag' }, svg); e.textContent = o.text; };
      if (last === top) {
        s('circle', { cx: top._x, cy: top._y, r: 5, class: 'pk' }, svg);
        put(place('최고·직전 ' + amount(top), top._x, top._y, 'up'));
      } else {
        s('circle', { cx: last._x, cy: last._y, r: 4.2, class: 'pt-last' }, svg);
        s('circle', { cx: top._x, cy: top._y, r: 5, class: 'pk' }, svg);
        var pkL = place('최고 ' + amount(top), top._x, top._y, 'up');
        /* 직전 거래 금액: 세 자리 가운데 점과 선을 가장 덜 가리는 곳. 최고 글자와 겹치는 자리는 쓰지 않는다. */
        var busy = [];
        ok.concat(exs).forEach(function (p) { if (p !== last) busy.push([p._x, p._y]); });
        ser.forEach(function (sr) {
          var v = (sr.tr.before ? [sr.tr.before] : []).concat(sr.tr.inside);
          for (var n2 = 1; n2 < v.length; n2++) {
            var x0 = x(v[n2 - 1].t), y0 = y(v[n2 - 1].v), x1 = x(v[n2].t), y1 = y(v[n2].v), steps = Math.max(1, Math.ceil(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) / 5));
            for (var q = 0; q <= steps; q++) busy.push([x0 + (x1 - x0) * q / steps, y0 + (y1 - y0) * q / steps]);
          }
        });
        var lastL = null, bestScore = 1e9;
        ['up', 'down', 'left'].forEach(function (side, rank) {
          var o = place('직전 ' + amount(last), last._x, last._y, side);
          if ((o.a < pkL.b && o.b > pkL.a && o.t < pkL.u && o.u > pkL.t) || o.u > f.B - 1 || o.a < f.L + 2 || (side === 'up' && last._y - 10 < 11)) return;
          var n3 = 0;
          busy.forEach(function (pt) { if (pt[0] > o.a - 2 && pt[0] < o.b + 2 && pt[1] > o.t - 2 && pt[1] < o.u + 2) n3++; });
          var score = n3 * 10 + rank;
          if (score < bestScore) { bestScore = score; lastL = o; }
        });
        put(pkL); put(lastL || place('직전 ' + amount(last), last._x, last._y, 'up'));
      }
    }
    /* 선 끝 이름표(넓은 화면에서 비교할 때). 좁은 화면에서는 위의 칩이 범례 구실을 한다. */
    if (many && !small) {
      ends.sort(function (a, b) { return a.y - b.y; });
      for (var n = 1; n < ends.length; n++) if (ends[n].y - ends[n - 1].y < 14) ends[n].y = ends[n - 1].y + 14;
      ends.forEach(function (e) {
        s('line', { x1: e.x + 5, x2: f.R + 5, y1: e.y, y2: e.y, class: 'lead', style: '--k:' + e.c }, svg);
        var t = s('text', { x: f.R + 8, y: e.y + 4, class: 'end' }, svg); t.textContent = e.name;
      });
    }

    /* 아래 칸: 거래 수(뺀 거래도 실제 거래라 센다). 신고 기한이 안 지난 기간은 빗금. */
    var wip = false;
    if (showVol) {
      var map = vmap, keys = vkeys;
      var vtop = f.B + 30, vbot = f.H - 4, mx = vmax;
      var l1 = s('text', { x: f.L - 6, y: vtop + 9, 'text-anchor': 'end', class: 'vlab' }, svg); l1.textContent = mx + '건';
      var l2 = s('text', { x: f.L - 6, y: vbot, 'text-anchor': 'end', class: 'vlab' }, svg); l2.textContent = '거래';
      s('line', { x1: f.L, x2: f.R, y1: vbot, y2: vbot, class: 'base' }, svg);
      keys.forEach(function (key) {
        var bs = volSpan(key, vu), a = Math.max(x(Math.max(bs[0], t0)), f.L), z = Math.min(x(Math.min(bs[1], t1)), f.R);
        var w = Math.max(1.5, (z - a) - (z - a > 6 ? 2 : 0.6)), hg = Math.max(2, (vbot - vtop) * map[key] / mx), open = bs[1] > END - FRESH;
        if (open) wip = true;
        var rc = s('rect', { x: (a + z) / 2 - w / 2, y: vbot - hg, width: w, height: hg, rx: Math.min(2, w / 2), class: 'vb' + (open ? ' vb-wip' : '') }, svg);
        if (open) rc.setAttribute('style', 'fill:url(#' + id + 'h)');
      });
    }

    /* 범례: 그려진 것만 */
    function legend(svgInner, text) { var it = h('span'); var ic = document.createElementNS(NS, 'svg'); ic.setAttribute('width', 20); ic.setAttribute('height', 10); ic.setAttribute('viewBox', '0 0 20 10'); ic.setAttribute('aria-hidden', 'true'); svgInner(ic); it.appendChild(ic); it.appendChild(document.createTextNode(text)); self.leg.appendChild(it); }
    if (ok.length) legend(function (ic) { s('circle', { cx: 10, cy: 5, r: 3, class: 'pt' }, ic); }, '실거래');
    if (ser[0].tr.inside.length > 1) legend(function (ic) { s('path', { d: 'M1,5H19', class: 'tr', style: '--k:var(--s1)' }, ic); }, '추세(앞뒤 3개월 중간값)');
    if (hasGap) legend(function (ic) { s('path', { d: 'M1,5H19', class: 'tr-gap', style: '--k:var(--muted)' }, ic); }, '6개월 넘게 거래 없음');
    if (exs.length) legend(function (ic) { s('circle', { cx: 10, cy: 5, r: 3.2, class: 'pt-x' }, ic); }, '직거래·시세와 큰 차이(추세에서 제외)');
    if (showVol) legend(function (ic) { s('rect', { x: 6, y: 1, width: 8, height: 8, rx: 1.5, class: 'vb' }, ic); }, VOLNAME[vu] + ' 거래 수');
    if (wip) legend(function (ic) { s('rect', { x: 6, y: 1, width: 8, height: 8, rx: 1.5, class: 'vb vb-wip', style: 'fill:url(#' + id + 'h)' }, ic); }, '집계 중(신고 기한 30일 전)');

    /* 살펴보기: 거래 하나씩 */
    var stops = inR.slice().sort(function (a, b) { return a.t - b.t; }).map(function (p) {
      var tv = trendAt(g.i, p.t);
      return {
        x: p._x, y: p._y, p: p,
        price: mode === 'py' ? '평당 ' + perPy(p.p / k) + ' · ' + full(p.p) : full(p.p),
        meta: [p.fl !== '' ? p.fl + '층' : '', p.dong ? p.dong + '동' : ''].filter(Boolean).join(' · '),
        tags: [p.H ? '당시 신고가' : '', p.ex ? '추세에서 제외: ' + p.ex : ''].filter(Boolean),
        rows: [['추세', tv ? short(tv.v / k) : '—', null]].concat(ser.slice(1).map(function (sr) {
          var cv = trendAt(sr.g.i, p.t);
          return [sr.name, cv ? short(cv.v / sr.k) : '거래 없음(6개월)', sr.c];
        }))
      };
    });
    var obst = stops.map(function (o) { return { x: o.x, y: o.y }; });
    ser.slice(1).forEach(function (sr) { sr.tr.inside.forEach(function (v) { obst.push({ x: x(v.t), y: y(v.v) }); }); });
    this.hover(svg, f, stops, small, obst);
    this.plot.insertBefore(svg, this.tip);
  };

  /* 좁은 화면의 값 칸: 평소에는 안내 문구 */
  Chart.prototype.idle = function () {
    this.read.textContent = '';
    this.read.appendChild(h('span', 'rd-hint', '그래프를 누른 채 좌우로 밀면 거래가 하나씩 보여요.'));
  };
  Chart.prototype.hover = function (svg, f, stops, small, obst) {
    if (!stops.length) return;
    var self = this, cross = s('line', { y1: f.T - 8, y2: f.B, class: 'cross' }, svg), ring = s('circle', { r: 6.5, class: 'ring' }, svg);
    cross.style.display = ring.style.display = 'none';
    var hit = s('rect', { x: f.L - 10, y: 0, width: f.R - f.L + 20, height: f.H, fill: 'transparent', tabindex: 0, class: 'hit', 'aria-label': '거래 하나씩 살펴보기(좌우 방향키)' }, svg);
    var cur = stops.length - 1;
    function line(parent, cls, parts) { var d = h('div', cls); parts.forEach(function (p) { if (p) d.appendChild(p); }); parent.appendChild(d); return d; }
    function keyEl(c) { var k2 = h('span', 'line-key'); k2.style.setProperty('--k', c); return k2; }
    function show(k) {
      cur = k; var st = stops[k];
      cross.setAttribute('x1', st.x); cross.setAttribute('x2', st.x); cross.style.display = '';
      ring.setAttribute('cx', st.x); ring.setAttribute('cy', st.y); ring.style.display = '';
      var into = small ? self.read : self.tip; into.textContent = '';
      var first = [h('span', 'rd-d', ymd(st.p.d)), h('b', null, st.price), st.meta ? h('span', 'rd-m', st.meta) : null];
      st.tags.forEach(function (t) { first.push(h('span', 'chip' + (t === '당시 신고가' ? ' chip-up' : ''), t)); });
      line(into, 'rd-1', first);
      var second = [];
      st.rows.forEach(function (r) { var it = h('span', 'rd-i'); if (r[2]) it.appendChild(keyEl(r[2])); it.appendChild(document.createTextNode(r[0] + ' ')); it.appendChild(h('b', null, r[1])); second.push(it); });
      line(into, 'rd-2', second);
      if (small) return;
      /* 값 상자는 네 자리(좌우 × 위아래) 가운데 점과 선을 가장 덜 가리는 곳에 둔다 */
      var tip = self.tip; tip.hidden = false;
      var pw = self.plot.clientWidth, tw = tip.offsetWidth, th = tip.offsetHeight, best = null;
      [st.x + 14, st.x - tw - 14].forEach(function (lx, xi) {
        lx = Math.max(0, Math.min(pw - tw - 2, lx));
        [Math.max(0, f.T - 14), Math.max(0, f.B - th - 8)].forEach(function (ty, yi) {
          var n = 0;
          obst.forEach(function (o) { if (o.x >= lx - 4 && o.x <= lx + tw + 4 && o.y >= ty - 4 && o.y <= ty + th + 4) n++; });
          if (st.x >= lx && st.x <= lx + tw && st.y >= ty && st.y <= ty + th) n += 1000;
          var score = n * 10 + yi * 2 + (xi === (st.x > pw / 2 ? 1 : 0) ? 0 : 1);
          if (!best || score < best.s) best = { s: score, x: lx, y: ty };
        });
      });
      tip.style.left = best.x + 'px'; tip.style.top = best.y + 'px';
    }
    function hide() { cross.style.display = ring.style.display = 'none'; self.tip.hidden = true; if (small) self.idle(); }
    function near(e) {
      var r = svg.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = 0, bd = 1e9;
      stops.forEach(function (st) { var dd = Math.abs(st.x - mx); if (dd < bd) bd = dd; });
      var by = 1e9;
      stops.forEach(function (st, k) { if (Math.abs(st.x - mx) <= bd + 4) { var dy = Math.abs(st.y - my); if (dy < by) { by = dy; best = k; } } });
      return best;
    }
    hit.addEventListener('pointermove', function (e) { show(near(e)); });
    hit.addEventListener('pointerdown', function (e) { show(near(e)); if (e.pointerType !== 'mouse' && hit.setPointerCapture) { try { hit.setPointerCapture(e.pointerId); } catch (er) { /* 일부 브라우저는 지원하지 않는다 */ } } });
    hit.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    hit.addEventListener('focus', function () { if (byKeyboard) { self.plot.classList.add('kb'); show(cur); } });
    hit.addEventListener('blur', function () { self.plot.classList.remove('kb'); hide(); });
    hit.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && cur > 0) { show(cur - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight' && cur < stops.length - 1) { show(cur + 1); e.preventDefault(); }
    });
  };

  /* 표로 보기: 달마다 거래 수와 중간값(추세에 넣는 거래 기준), 비교 평형은 그 달 중간값 */
  Chart.prototype.table = function () {
    var self = this, sp = this.span(), wrap = this.tbl, mode = this.mode; wrap.textContent = '';
    var list = [{ g: this.g }].concat(this.cmp);
    var per = list.map(function (it) {
      var kk = mode === 'py' ? (it.g.py || 1) : 1, m = {};
      trades(it.g.i).forEach(function (p) { if (p.ex || p.t < sp[0] || p.t > sp[1]) return; var key = p.d.slice(0, 6); (m[key] = m[key] || []).push(p.p / kk); });
      return { name: self.label(it.g), m: m };
    });
    var fv = mode === 'py' ? perPy : full;
    var tb = h('table', 'trades'), thead = h('thead'), tr = h('tr'), tbody = h('tbody');
    ['월', per[0].name + ' 거래', '중간값', '최고', '최저'].concat(per.slice(1).map(function (p) { return p.name + ' 중간값'; })).forEach(function (t) { var e = h('th', null, t); e.setAttribute('scope', 'col'); tr.appendChild(e); });
    var keys = {}; per.forEach(function (p) { Object.keys(p.m).forEach(function (key) { keys[key] = 1; }); });
    Object.keys(keys).sort().reverse().forEach(function (key) {
      var r = h('tr'), a = per[0].m[key];
      [key.slice(0, 4) + '.' + key.slice(4), a ? a.length + '건' : '', a ? fv(median(a)) : '', a ? fv(Math.max.apply(null, a)) : '', a ? fv(Math.min.apply(null, a)) : '']
        .concat(per.slice(1).map(function (p) { var b = p.m[key]; return b ? fv(median(b)) + ' (' + b.length + '건)' : ''; }))
        .forEach(function (v) { r.appendChild(h('td', null, v)); });
      tbody.appendChild(r);
    });
    thead.appendChild(tr); tb.appendChild(thead); tb.appendChild(tbody); wrap.appendChild(tb);
  };

  /* 평형 줄에 붙이기: 처음 펼칠 때 거래 기록을 받아서 그린다 */
  window.APGChart = {
    mount: function (body, g, details) {
      var made = null, asked = false;
      function go() {
        if (!details.open) return;
        if (made) { made.draw(); return; }
        if (asked || !window.APGHist) return;
        asked = true;
        window.APGHist.load(function (hist) {
          if (!hist) { asked = false; return; }
          H = hist;
          if (!trades(g.i).length) return;        /* 2006년 이후 거래가 없는 평형은 그래프를 만들지 않는다 */
          made = new Chart(body, G[g.i]); made.draw();
        });
      }
      details.addEventListener('toggle', go);
      if (details.open) go();
    }
  };
})();
