// 그래프 시안용 평형별 전체 거래 기록(site/chart-proto/hist.js)을 만든다.
// update.mjs의 aggregate()와 같은 규칙: 단지 이름(괄호 앞)과 전용면적으로 평형 줄을 찾고, 해제된 거래(c === 'O')는 뺀다.
import { readFile, writeFile } from 'node:fs/promises';
const S = JSON.parse(await readFile(new URL('../raw/rows.json', import.meta.url), 'utf8'));
const src = await readFile(new URL('../site/data.js', import.meta.url), 'utf8');
const w = {}; new Function('window', src)(w);
const D = w.APG;
const gkey = (n) => n.replace(/\(.*$/, '');
const dt = (r) => r.y * 10000 + r.m * 100 + r.d;
const G = D.cfg.map((l) => { const f = l.split('|'); return { keys: f[2].split(','), areas: f[4] ? f[4].split(',').map(Number) : [], v: [] }; });
for (const r of S.rows) {
  const k = gkey(r.n);
  const g = G.find((g) => g.keys.includes(k) && g.areas.includes(r.a));
  if (!g || r.c === 'O') continue;
  g.v.push(r);
}
const h = G.map((g) => g.v.sort((a, b) => dt(a) - dt(b) || a.p - b.p)
  .map((r) => [dt(r), r.p, r.f == null ? '' : r.f, r.dong || '', r.g === '직거래' ? 'D' : ''].join(',')).join(';'));
const out = '/* 그래프 시안용 평형별 전체 거래 기록(해제 제외). 줄 번호 = data.js cfg 번호. 계약일,금액(만원),층,동,D=직거래 */\n'
  + 'window.APG_HIST=' + JSON.stringify({ asOf: D.asOf, h }) + ';\n';
await writeFile(new URL('../site/chart-proto/hist.js', import.meta.url), out);
console.log('rows', h.reduce((s, x) => s + (x ? x.split(';').length : 0), 0), 'bytes', out.length);
