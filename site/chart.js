/* 실거래 전광판 — 평형별 가격 흐름 그래프(실거래 점 + 추세선). 평형을 펼치면 최근 거래 아래에 나온다.
   점   = 실거래 한 건
   선   = 그 거래 앞뒤 3개월 거래의 중간값(추세). 6개월 넘게 거래가 없던 구간은 점선으로 잇는다.
   고리 = 기간 최고가, 진한 점 = 직전(가장 최근) 거래. 둘 다 금액을 적는다.
   회색 빈 점 = 직거래이거나 주변 시세(앞뒤 1년 중간값)의 60%에 못 미치는 거래. 선·축·요약 계산에서 뺀다.
   바탕 한가운데에는 회사 로고 글씨로 된 '연세부동산중개법인(주)' 워터마크를 흐리게 깐다(무단 도용 방지).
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

    /* 워터마크: 화면을 갈무리해 가져가도 출처가 남게, 회사 로고 글씨를 그래프 한가운데에 크고 흐리게 깐다(자료 뒤쪽). */
    var pw = f.R - f.L, wmW = Math.min(640, Math.max(pw * 0.62, Math.min(pw * 0.9, 260))), wmK = wmW / WM.w;
    s('path', { d: WM.d, 'fill-rule': 'evenodd', class: 'wm', 'aria-hidden': 'true',
      style: 'fill:var(--ink,#2a211b);opacity:var(--wm-op,.06);pointer-events:none',   /* 화면 파일이 예전 것이어도 흐리게 나오도록 여기에 직접 적는다 */
      transform: 'translate(' + (f.L + (pw - wmW) / 2).toFixed(1) + ',' + ((f.T + f.B) / 2 - WM.h * wmK / 2).toFixed(1) + ') scale(' + wmK.toFixed(4) + ')' }, svg);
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

  /* 워터마크 글씨: 회사 로고(logo.png)의 한글 글씨를 윤곽선으로 뜬 것 + 같은 굵기의 명조로 붙인 '(주)'. 가로 1000 기준. */
  var WM = { w: 1000, h: 109.3, d: 'M868 104.3C842.4 76.7 842.3 36.3 867.7 8.9C872.2 4 873.3 5.8 869.4 11.8C850.9 40 850.7 71.8 868.9 100.1C872.2 105.3 872.6 106.4 871 106.9C870.8 107 869.4 105.8 868 104.3ZM975 106.1C974.8 105.5 975.7 103.8 978.2 100C987.7 85.3 991.1 74.1 991.1 56.9C991.2 38.7 987.7 27.3 977.2 11.4C973 5 975.3 4.2 980.5 10.3C1004.7 38.3 1004.3 75.4 979.6 103.6C976.4 107.2 975.5 107.7 975 106.1ZM161 97.6C160.5 97.3 160.3 91.9 160.1 55C159.9 6.9 160.4 11.4 155 8.1C150.3 5.2 149.4 4.2 150.7 3.1C152 2 155.3 2.2 158.9 3.7C160.1 4.1 161.4 4.5 161.9 4.5C162.9 4.5 166.1 6.2 166.8 7.1C167.5 8 167.6 81.2 166.9 86.1C165.5 95.8 163.7 99.3 161 97.6ZM644.6 97.2C643.5 96.3 643.5 96.3 643.3 75.6C643 50.8 643.7 52.7 635.5 54.1C631.1 54.9 631.4 53.8 631.1 70.8C630.8 88.6 630 92 626.5 91.2C624.4 90.6 624.4 90.7 624.4 52.8C624.4 12 625 16.1 618.8 12.7C612.1 9 615.3 6.9 624.2 9.2C631.9 11.2 631.3 9.2 631.3 30.3C631.4 51.3 630.8 49.5 637.2 49.5C643.8 49.5 643.3 51.2 643.3 30.4C643.3 10.4 643.5 11.3 638.7 8.3C633.5 4.9 632.9 4.2 634.3 3.1C635.6 2 638.3 2.2 641.8 3.6C643 4 644.7 4.5 645.6 4.7C648.6 5.2 651.1 8.1 650.8 10.4C650.6 11.5 650.3 30.4 650.1 52.5C649.7 90.7 649.6 92.7 648.8 94.5C647.3 98 646.3 98.6 644.6 97.2ZM698.8 97.4C698 96.8 697.9 96 697.7 82C697.5 65.3 697.6 66.1 694 64.6C689.5 62.8 689 62.3 690.3 61C691.9 59.4 702.3 60.4 704.4 62.4C704.6 62.5 704.8 64.2 704.9 66.1C705.3 71.4 704.3 71.1 719.1 71.1C734.3 71.1 733.9 71.2 733.6 66.5C733.4 63.5 732.8 62.6 729.4 60.8C726 58.9 726.5 57.1 730.5 57.1C733.8 57.1 733.7 57.4 733.7 44.9C733.7 32 733.8 32.3 729.9 32.6C728.7 32.7 726.3 32.9 724.6 33.1C723 33.2 720.8 33.6 719.8 34C718.5 34.4 717.6 34.5 716.8 34.2C714.1 33.1 713.9 33.6 713.2 41.7C712.4 52 709.1 56.7 706.7 50.9C706 49 705.2 48.9 693.9 49.1C682.4 49.2 682.1 49.3 680.5 52C678.9 54.7 677.3 55.4 676 54.1C675 53.1 675 52.9 674.9 37.4C674.7 19.9 674.7 20 670.7 18.9C662.8 16.7 666.2 12.7 674.7 14.2C682.2 15.5 682 15.3 682 21.3C682 27.1 681.1 26.7 694.2 26.4C707.1 26 706.7 26.1 706.7 21.2C706.7 17.2 705.8 15.9 702 13.9C698.9 12.3 698.3 11.5 699.2 10.5C700.1 9.3 708.7 9.9 711.5 11.3L713.7 12.4L713.9 19.9C714.2 29.7 713.4 29 723.7 28.6C734.4 28.3 733.7 29 733.7 19.3C733.7 10.4 733.4 9.8 727.1 6.9C720.2 3.7 722.2 0.5 730 2.3C735.3 3.5 739.6 5.1 740.5 6.2C742.3 8.6 741.6 48.7 739.6 54.8C738.6 57.6 738.6 57.6 739.6 59C740.9 60.9 741 85.7 739.7 91.7C738.6 96.9 735.2 98.1 734.1 93.8C733.3 90.8 733.4 90.8 718.9 91.1C704.7 91.5 704.7 91.5 703.6 94.2C702.1 97.5 700.5 98.6 698.8 97.4ZM220.4 96.9C219.9 96.3 219.7 92.1 219.5 75.9C219.3 58.6 219.2 55.7 218.6 55.3C216.4 53.9 197.6 55.4 192.4 57.4C190.3 58.2 190.3 58.2 186.6 57C177.5 54 173.1 49.5 179.8 50.1C194 51.4 219.3 51.5 231.3 50.4C233.8 50.1 238.8 49.8 242.6 49.7C248 49.4 249.9 49.2 251.7 48.4C259.4 45.2 271.5 49 266.9 53.1C265.4 54.4 265.4 54.4 246.8 54.4C231.3 54.4 228 54.5 227.5 55.1C227 55.6 226.8 58.8 226.6 71.4C226.4 80 226.1 87.8 225.9 88.6C225.6 89.5 225.2 91.3 224.9 92.7C224.2 96.6 221.9 98.7 220.4 96.9ZM317.6 96.3C298.1 93.9 296.9 68.8 316 63.5C320.2 62.3 320.7 61.7 319.6 59.4C318.7 57.3 319 56.7 321.1 56.7C324.6 56.7 327 58.4 327.5 61.1C327.6 62.2 328.1 62.9 328.8 63.2C329.5 63.5 331.1 64.3 332.4 64.9C339.5 68.1 343.7 75.4 342.4 82.1C340.3 92.4 330.8 97.9 317.6 96.3ZM517.5 96.2C508.1 95 501.8 88.5 501.8 79.8C501.8 71.6 506.9 65 514.4 63.6C517.7 63 518.3 61.8 518.1 56.6C517.9 50.3 518.7 50.7 505.9 51C497 51.3 495.2 51.5 493.5 52.2C489.8 53.8 484.8 53.1 478.7 50C473.7 47.4 474.7 45.4 480.5 46.3C486 47.2 503.7 47.4 518 46.8C546.5 45.7 548.9 45.5 551.9 44.5C557.3 42.8 565.1 43.5 566.3 45.8C568.5 49.9 567.5 50.1 545.7 50.1C525 50.2 525.4 50.1 525.4 52.9C525.4 53.7 525.1 55.9 524.7 57.8C523.8 62 523.9 62.3 527.1 63.2C544.3 67.8 547 87 531.4 94.5C527.3 96.4 523 97 517.5 96.2ZM921.1 95.5C920.9 95.1 920.7 86.9 920.5 77.3C920.3 61.9 920.1 59.7 919.5 59.4C918.2 58.7 896.3 59.6 891.8 60.5C887.3 61.4 884.3 60.6 880 57.3C876.6 54.7 876.5 54.7 901.5 54.8C932.7 54.9 952.8 54.3 955.4 53.3C959.3 51.7 969 53.6 969 56C969 59.1 969.5 59 948.4 58.9C935.7 58.9 929.1 59.1 928.5 59.4C927.6 59.8 927.6 60.3 927.6 67.8C927.6 79.3 926.3 93.9 925.1 95.8C924.6 96.6 921.4 96.4 921.1 95.5ZM801.4 92.2C788.5 91.8 786.8 90.2 786.8 79.2C786.8 72.2 786.5 71.7 781.6 69.9C775 67.5 777.4 65.3 786.1 65.8C794.8 66.3 794.9 66.5 794.6 76C794.1 88.9 793.4 88.3 809.4 88.5C821.5 88.7 821.5 88.7 825.5 87.2C832.3 84.8 839.7 85.8 841 89.3C842.2 92.7 834 93.4 801.4 92.2ZM34.6 91.6C29.3 89.6 29.1 89.3 28.8 80.7C28.5 72.5 28.4 72.3 23.1 70.4C16.4 67.9 18.4 65.9 27.2 66.2C36.3 66.6 36 66.1 36 77.3C36 89.4 35.3 88.9 51.9 88.5C62.3 88.2 64.6 87.9 68.5 86.2C70.5 85.3 78.2 85.2 79.8 86C82.8 87.5 83.5 89.3 81.7 91.1C80.3 92.4 38.1 92.8 34.6 91.6ZM415.2 90.9C408.4 90 406.9 88 406.7 78.8C406.6 70.6 406.4 70.3 400.5 68.8C396.8 67.9 397.2 65.6 401.2 65C403.2 64.6 411.5 65.3 413 65.9C414.3 66.4 414.4 67.4 414.3 75.9C414.2 88.2 413.1 87.4 429.4 87.2C440.7 87 441.1 87 443 85.9C449.9 82.2 464 86.7 457.3 90.5C456.2 91.2 420.2 91.5 415.2 90.9ZM328.7 89.5C336.8 85.9 338.6 76.7 332.4 70.8C325.8 64.5 312.5 67 309.7 75C306 85.4 317.7 94.4 328.7 89.5ZM529 89.4C540.3 82.7 535.2 67.7 521.6 67.7C508.2 67.7 502.7 82.1 513.5 89C517.2 91.4 525.3 91.6 529 89.4ZM144.3 89.2C143.8 88.6 143.7 84.4 143.5 67.7C143.4 56.3 143.1 46.8 142.9 46.4C142.4 45.6 133.7 45.7 132.3 46.6C129.5 48.1 122.4 45.8 122.4 43.4C122.4 41.9 123 41.8 131.3 41.8C144.2 41.8 143.5 42.5 143.5 29.8C143.5 17.6 143.4 17.5 136.4 14C130.2 10.9 134.9 8.4 142.7 10.8C144.2 11.2 146.2 11.7 146.9 11.9C150.7 12.7 150.5 10.9 150.3 44C150.2 72.2 149.8 83.1 148.8 86.2C147.9 89.4 145.7 90.8 144.3 89.2ZM733.1 86.2C734 84.9 733.9 77.9 733 76.6C732.1 75.3 707.7 75 706 76.2C704.9 77 704.7 85.2 705.8 86.5C706.8 87.8 732.1 87.4 733.1 86.2ZM573.6 79.9C573.1 79.3 574 78.3 578.5 73.5C590.6 60.8 600 45.3 603 33C604.3 28.2 602.3 27.8 586.8 29.9C582.8 30.5 576.7 28 576.3 25.8C576.1 24.3 577.6 24.1 584.8 24.7C590.8 25.3 596.7 25.1 607.8 24C611 23.7 613.9 24.5 614.5 25.7C615 26.6 614.9 26.9 613.1 29.2C612.4 30.1 611.3 32.6 610.5 34.8C605.7 48.2 595.1 63.7 584.1 73.3C576.3 80.1 574.6 81.2 573.6 79.9ZM442 74.6C441.4 73.7 441.3 70.3 441.3 43.2C441.3 7.9 441.9 11.5 435.6 8.3C430.8 5.9 429.9 4.7 432 3.6C434.6 2.3 446.5 5 448.5 7.5C449.1 8.1 449.1 11 449 24.5C448.9 39.2 448.9 40.9 449.6 41.5C450.7 42.6 453.5 42.5 455.8 41.3C459.5 39.4 467.7 39.6 469 41.6C471.2 45 468.7 46.2 458.2 46.6C448.3 47 449.1 46.3 448.8 55.6C448.3 67.8 447.9 70.7 446.4 73.2C444.8 75.7 443.2 76.3 442 74.6ZM67 73.4C66.8 72.8 66.6 68.4 66.5 62.4C66.5 49.5 66.7 50.2 62.6 50C60.4 49.9 58.5 50.1 57.2 50.6C53.9 51.7 52.2 51.5 48.3 49.5C44 47.3 44.4 47.2 41.6 49.9C39.3 52.1 34.3 54.9 32.7 54.9C32.3 54.9 30.8 55.2 29.4 55.6C19.7 58.1 6.5 52.1 3.2 43.7C2.9 42.9 2.4 42.3 2.2 42.3C1.6 42.3 1.7 32.1 2.3 31.7C2.6 31.5 3.2 30.5 3.6 29.4C5.6 24.8 12.3 20 18.2 18.9C22.7 18 23.7 17.2 22.8 14.8C22.1 12.9 22.7 12.1 24.7 12.1C27.3 12.1 30 14.3 30.2 16.5C30.4 18.4 30.4 18.4 35.4 20.3C38 21.2 39.8 22.3 41.4 23.7L43.7 25.8L54 25.7C67.4 25.6 66.8 26 66.5 17.2C66.3 11.7 65.4 10.5 59.1 7.4C52 3.9 56 1.7 65.5 3.8C72.3 5.3 75.3 7.4 74.4 10.1C74.2 10.6 74 23.7 73.8 39.1C73.5 66.7 73.5 67.3 72.6 69.7C70.9 73.8 68.2 75.6 67 73.4ZM825.9 72.3C825.7 71.6 825.6 59.2 825.8 42.2L826.1 13.3L824.4 11.8C823.5 11 821.3 9.5 819.4 8.5C814.1 5.6 814.3 4.5 820.2 4.5C829.2 4.5 834.3 7.5 833.8 12.6C833.6 14.2 833.3 25.9 833.1 38.7C832.8 64.3 832.3 68.4 829.7 71.9C828.3 73.7 826.5 73.9 825.9 72.3ZM87.4 68.6C87.2 68.1 89 66 93 61.9C102.3 52.4 108.3 43.6 112.6 32.9C114.7 27.8 114.6 27.3 110.6 24.1C105.2 19.8 109.9 18.3 117.9 21.9C124.3 24.8 124.4 25.9 119.4 35.7C115.8 42.9 115.7 43.3 116.3 44.5C117.2 46.3 121.2 50.9 123.3 52.5C128.8 56.8 131.5 65.9 127.6 67.2C125.5 68 124.2 67.1 122.4 63.9C118.7 56.9 114.2 49.1 113.6 48.6C112.5 47.7 111.8 48.2 106.7 54C97.8 64.3 88.5 71.3 87.4 68.6ZM285 57.3C280 55.6 276.4 53.1 276.4 51.5C276.4 49.9 276.6 49.9 285.7 50.8C294.2 51.7 316.9 51.3 317.9 50.2C318.8 49.4 318.9 38.6 318 37.5C317.7 37.2 314.9 36.9 310.1 36.8C296.8 36.4 295.9 35.5 295.5 22.2C295.3 12.2 295.5 12.6 290.5 10.6C288 9.5 287.4 9.1 287.5 8.4C287.9 6.1 290.6 6 299.1 7.7C305.5 9 331.8 8.5 335.4 7C340.5 4.8 350.4 6 350.4 8.8C350.4 11.3 349 11.6 330.6 11.9C307.2 12.3 304.7 12.4 303.9 13.7C302.8 15.5 303.5 30.5 304.8 31.8C306.8 33.8 332.6 32.8 337.8 30.5C343.2 28.1 351.1 29.2 351.1 32.4C351.1 35.2 349.3 35.7 337.7 36C325.8 36.4 326.6 35.8 326.1 43.1C325.5 50.1 325.7 50.6 329 50.2C330.3 50 335.2 49.7 339.9 49.5C345.7 49.2 348.9 48.9 350.1 48.4C356 45.9 368.4 47.9 368.4 51.3C368.4 54.3 368.4 54.3 338 54.5C308.1 54.8 301 55.3 293.3 57.6C289.6 58.7 288.8 58.7 285 57.3ZM374.4 56.2C373.5 55.3 374.5 54.3 379.3 50.8C387.9 44.7 398.3 33.3 402.8 25.1C405 21.2 404.8 20.6 400.8 17C394.6 11.4 397.8 10 406.8 14.3C415 18.3 415.5 19.5 411.3 26.4C408.8 30.7 408.8 30.7 409.9 32.1C411.9 34.9 416.9 39.1 420.3 40.7C427.2 44 431.8 52.8 427.5 54.5C425.8 55.1 424.5 54.2 419.3 48.7C416.7 46.1 412.6 41.9 410.3 39.5C405.2 34.2 406.1 34.3 401.6 38.6C389.8 49.6 376.5 58.2 374.4 56.2ZM778.5 55C756 51 755.2 23.6 777.4 18.6C782.3 17.5 782.9 17.1 782.5 14.4C782.2 12.3 782.3 12.2 783.3 11.9C786.1 11.2 789.5 13.4 789.9 16.2C790.2 18.3 790.1 18.3 794.8 20C809.5 25.5 810.4 46.1 796.2 53C791.1 55.5 784.8 56.2 778.5 55ZM30.5 49.9C44.2 45.3 42.4 26.1 27.9 23.8C17.3 22.2 9.1 28.3 9.3 37.6C9.5 47.2 20.2 53.4 30.5 49.9ZM788.5 50C805.2 45.6 801.3 23 783.9 22.9C775.4 22.9 768.6 29.2 768.7 36.9C768.7 46.5 778.1 52.6 788.5 50ZM65.5 44.9C66.7 43.7 66.8 30.8 65.7 30.1C64.6 29.4 58.2 29.6 56.4 30.4C54.2 31.3 52.4 31.2 50 30.1C47.4 29 45.6 28.9 46.1 30C46.9 31.7 46.9 41.1 46.2 42.9C44.9 45.8 45.4 46 55.8 45.8C63.7 45.7 64.8 45.6 65.5 44.9ZM886.3 45.2C885.9 44.1 886.5 43.8 893.5 40.9C913 33.1 938.1 17.4 934.9 14.9C934 14.2 910.4 14.5 906.2 15.3C900.4 16.4 900 16.4 897 14.9C888.8 10.8 889.1 10.8 915.5 10.6C937.1 10.4 938.3 10.4 940.9 9.5C944.3 8.3 949.1 9.1 949.8 11.1C950.3 12.5 940.7 21.3 933.1 26.5C931.2 27.8 930.3 28.7 930.4 29.2C930.6 30.2 944.8 34.1 950.1 34.6C957.7 35.3 963.1 39.7 959 41.9C957.7 42.5 957.4 42.5 939.7 37.3C921.6 32.1 923.3 32.3 917.8 35C905.5 41.2 887.1 47.1 886.3 45.2ZM199.3 44.4C198.7 43.6 198.6 40.8 198.4 28.9C198.1 12.2 198.4 13.3 193.4 11.6C186.5 9.2 189.9 6.8 198.8 7.8C205.1 8.4 205.6 8.9 205.6 13.9C205.6 19.4 204.4 19.1 222 18.8C239 18.5 238 18.8 238 14.1C238 10.7 237.1 9.6 233.1 7.8C228 5.6 229.5 3.8 236.4 4.2C246.7 4.9 246.7 4.7 244.8 34.3C244.2 42.8 241.8 45.8 238.6 42L237.1 40.3L222.1 40.4C205.2 40.6 206.2 40.5 204.2 43.2C202.3 45.6 200.4 46.1 199.3 44.4ZM706 43.6C707.2 42 706.9 31.7 705.6 30.8C704.1 29.7 683.8 30.2 682.6 31.4C681.7 32.2 681.7 43.6 682.5 44.5C683.7 45.7 704.9 44.8 706 43.6ZM481.8 38.5C481.2 37.8 482.7 36.4 484 36.4C484.4 36.4 486.6 35.8 489 35.1C491.3 34.3 494.2 33.4 495.3 33.1C498.1 32.3 506 29.4 507.9 28.5C521.6 22.1 534 14.1 532.9 12.2C532.2 11.1 511.4 11.8 504.1 13.3C500.1 14.1 498.2 13.8 494.2 11.9C488.1 8.8 488.4 6.4 494.7 7.5C498.3 8.1 532.1 8.1 541.2 7.4C545.4 7.1 548.4 7.8 548.4 9.2C548.4 10 539.6 17.1 533.7 21.1C528.1 24.8 527.9 25.7 532.4 26.2C533.6 26.4 536 26.7 537.6 27C539.2 27.3 541.9 27.4 543.6 27.3C553.2 26.5 563.6 31.8 558.2 34.7C557.2 35.2 552.5 34.9 550.6 34.2C550 33.9 547.9 33.4 545.9 33.1C543.9 32.7 541.5 32.2 540.5 32C539.5 31.7 536.3 31 533.3 30.3C530.3 29.7 526.9 28.8 525.7 28.5C523 27.6 521.6 27.8 517.3 29.7C513.3 31.4 505.3 34.1 499.3 35.7C497 36.4 494 37.2 492.8 37.6C487.6 39.1 482.6 39.5 481.8 38.5ZM227.5 36.2C238.9 35.8 238 36.4 238 29.1C238 21.8 239.6 22.4 222.1 22.6C204.2 22.7 205.6 22.1 205.6 30C205.6 37 205.6 37.1 212.7 36.7C215.6 36.6 222.3 36.3 227.5 36.2Z' };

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
