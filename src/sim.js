// 밸런스 시뮬레이터: node src/sim.js [판 수]
// 세 가지 플레이어로 등급 분포를 재고, '상위 n%' 표시에 쓰는 quant.json을 '대충 하는 플레이어' 기준으로 다시 쓴다.
//  - random: 아무거나 누른다
//  - badge : 선택지 효과 배지를 보고 가장 좋은 쪽을 고른다. 이지모드(EASY)에서는 숨은 지표·결단력·감점 점선 배지도 보이므로 한 개에 2점쯤으로 친다
//  - casual: 60%는 badge처럼, 40%는 아무거나 고른다
const G = require('./engine.js');
const N = +process.argv[2] || 10000;
const MID = [1.5, 4.5, 9.5, 15.5]; // ui.js FX_MID와 같은 값 (경제 등은 엔진 BADGE_W배로 본다)
const EASY = false; // ui.js의 EASY와 같은 값
const HINT = EASY ? 2 : 0;
const seen = c => G.parseFx(c.fx).reduce((a, { k, s, lv }) => a + (G.VIS.includes(k) ? s * MID[lv] * (G.BADGE_W[k] || 1) : (k === 'cro' ? -s : s) * HINT), 0)
  - (c.ev ? HINT : 0) - (c.pen ? HINT : 0) - (c.fut ? (c.fut >= 20 ? 4.5 : 1.5) : 0)
  + (c.coh || 0) * 0.1; // 지지층 결속·미래 세대 부담 배지도 보인다
const best = (list, bonus = () => 0) => { const v = list.map(c => seen(c) + bonus(c)); return v.indexOf(Math.max(...v)); };

function play(mode, i) {
  const s = G.newGame(1000 + i * 7919);
  const r = G.mulberry(i * 31 + 7);
  G.begin(s, '테스트', '든든한율당', Math.floor(r() * 3));
  let guard = 0;
  while (s.phase !== 'end' && guard++ < 2000) {
    if (s.phase === 'event') {
      const e = G.EV[s.cur], ch = e.ch;
      const smart = mode === 'badge' || (mode === 'casual' && r() < 0.6);
      // 딜레마의 '내 기조' 배지는 지지율 화살표에 1.5쯤 더해져 보인다
      G.choose(s, smart ? best(ch, c => 1.5 * G.focusSide(s, e, c)) : Math.floor(r() * ch.length));
      continue;
    }
    if (mode === 'random') {
      if (r() < 0.12) G.propose(s, G.POLICIES[Math.floor(r() * G.POLICIES.length)].id);
      if (s.week % 52 === 0) s.focus = ['eco', 'wel', 'sec', 'asm'][Math.floor(r() * 4)];
    } else {
      if (s.week % 4 === 0) {
        const ok = G.policyOpen(s) ? G.POLICIES.filter(p => G.policyReady(s, p.id) && (!p.bill || G.passChance(s) > 0.45) && seen(p) > 0) : [];
        if (ok.length) G.propose(s, ok[best(ok)].id);
      }
      if (s.week % 13 === 0) s.focus = ['eco', 'wel', 'sec', 'asm'].sort((a, b) => s.v[a] - s.v[b])[0];
    }
    G.tick(s);
  }
  return s;
}

const pc = (o, n) => Object.keys(o).sort().map(k => `${k} ${(100 * o[k] / n).toFixed(1)}%`).join(' · ');
let quant = null;
for (const mode of ['random', 'badge', 'casual']) {
  const totals = [], grades = {}, ends = {}; let bills = 0, passed = 0, dec = 0;
  for (let i = 0; i < N; i++) {
    const s = play(mode, i);
    for (const f of s.feed) { if (f.kind === 'bill-ok') { bills++; passed++; } if (f.kind === 'bill-no') bills++; }
    totals.push(s.result.score.total); dec += s.decisions;
    grades[s.result.grade] = (grades[s.result.grade] || 0) + 1;
    ends[s.over || 'full'] = (ends[s.over || 'full'] || 0) + 1;
  }
  totals.sort((a, b) => a - b);
  const at = p => totals[Math.floor(p * (N - 1))];
  console.log(`\n== ${mode}`);
  console.log('grades  ', pc(grades, N));
  console.log('ends    ', pc(ends, N));
  console.log('score   ', [0.1, 0.25, 0.5, 0.75, 0.9].map(p => p + ':' + at(p)).join(' '));
  console.log('bill pass', (passed / bills).toFixed(2), '· decisions/game', (dec / N).toFixed(1));
  if (mode === 'casual') { quant = []; for (let p = 0; p <= 100; p++) quant.push(totals[Math.min(N - 1, Math.floor(p / 100 * N))]); }
}
require('fs').writeFileSync(require('path').join(__dirname, 'quant.json'), JSON.stringify(quant));
