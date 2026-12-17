const G = require('./engine.js');
const N = +process.argv[2] || 10000;
const totals = [], grades = {}, ends = {}; let bills = 0, passed = 0, minors = 0;
for (let i = 0; i < N; i++) {
  const s = G.newGame(1000 + i * 7919);
  const r = G.mulberry(i * 31 + 7);
  G.begin(s, '테스트', '미래한율당', Math.floor(r() * 3));
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 2000) {
    if (s.phase === 'event') { G.choose(s, Math.floor(r() * G.EV[s.cur].ch.length)); continue; }
    if (r() < 0.12) { const p = G.POLICIES[Math.floor(r() * G.POLICIES.length)]; G.propose(s, p.id); }
    if (s.week % 52 === 0) s.focus = ['eco', 'wel', 'sec', 'asm'][Math.floor(r() * 4)];
    G.tick(s);
  }
  for (const f of s.feed) { if (f.kind === 'bill-ok') { bills++; passed++; } if (f.kind === 'bill-no') bills++; if (f.kind === 'minor') minors++; }
  totals.push(s.result.score.total);
  grades[s.result.grade] = (grades[s.result.grade] || 0) + 1;
  ends[s.over || 'full'] = (ends[s.over || 'full'] || 0) + 1;
  if (i < 1) console.log(s.result.title, s.week, s.decisions, '\n' + s.result.summary.join(' '));
}
totals.sort((a, b) => a - b);
const pct = p => totals[Math.floor(p * (N - 1))];
console.log('quantiles', [0.01, 0.1, 0.35, 0.65, 0.9, 0.97, 0.99].map(p => p + ':' + pct(p)).join(' '));
console.log('grades', grades, 'ends', ends, 'bill pass', passed / bills, 'minors/game', minors / N);
const q = []; for (let p = 0; p <= 100; p++) q.push(totals[Math.min(N - 1, Math.floor(p / 100 * N))]);
require('fs').writeFileSync('quant.json', JSON.stringify(q));
{ let dec = 0; for (let i = 0; i < 500; i++) { const s = G.newGame(5 + i); const r = G.mulberry(i); G.begin(s, 'a', 'b', 0); let g = 0; while (s.phase !== 'end' && g++ < 2000) { if (s.phase === 'event') G.choose(s, 0); else G.tick(s); } dec += s.decisions; } console.log('decisions/game', dec / 500); }
