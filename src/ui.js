{
const $ = id => document.getElementById(id);
const app = $('app');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMES = Object.fromEntries([...STATS, ...HIDDEN]);
const LEADERS = [['대서양연방 대통령', '하워드 클라인'], ['대륙국 주석', '룽전위'], ['열도국 총리', '사카모토 레이'], ['북율 국무위원장', '리창혁']];
let held = false;
let S = null, view = 'start', spd = 1, running = false, ff = false, auto = false, acc = 0, autoT = null, autoKey = null;

const store = {
  get() { try { return JSON.parse(localStorage.getItem('hanyul-presidents') || '[]'); } catch (e) { return []; } },
  add(x) { try { const a = store.get(); a.unshift(x); localStorage.setItem('hanyul-presidents', JSON.stringify(a.slice(0, 30))); localStorage.setItem('unsu-count', String(store.count() + 1)); } catch (e) {} },
  // 기념관은 30명까지만 남기므로, 몇 대 대통령인지는 마친 임기 수를 따로 센다 (예전 기록만 있으면 기념관 수로 시작)
  count() { try { return Math.max(+localStorage.getItem('unsu-count') || 0, store.get().length); } catch (e) { return store.get().length; } }
};
// 지난 네 판에서 본 사건: 다음 판에서 덜 나오게 엔진에 넘긴다 (pickRandom의 RECENT_W)
const RECENT_KEY = 'unsu-recent';
function recentEvents() { try { return (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')); } catch (e) { return []; } }
function saveRecent(ids) { try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); a.unshift(ids || []); localStorage.setItem(RECENT_KEY, JSON.stringify(a.slice(0, 4))); } catch (e) {} }
// 진행 중인 판은 이 브라우저에 저장해 새로고침해도 이어진다 (window.claude.hot은 있으면 함께 쓴다)
const GAME_KEY = 'unsu-game';
let saveT = null;
function saveNow() {
  clearTimeout(saveT); saveT = null;
  try { if (S && view !== 'start') localStorage.setItem(GAME_KEY, JSON.stringify({ S, view, spd, held })); else localStorage.removeItem(GAME_KEY); } catch (e) {}
}
function save() {
  window.claude?.hot?.snapshot?.(() => ({ S, view, spd, held }));
  // 시간이 흐를 때는 1초에 한 번만 쓰고, 화면이 바뀌거나 결정할 때는 바로 쓴다
  if (S && S.phase === 'run' && view === 'game') { if (!saveT) saveT = setTimeout(saveNow, 1000); } else saveNow();
}
function loadSaved() { try { const d = JSON.parse(localStorage.getItem(GAME_KEY) || 'null'); return d && d.S && d.S.v ? d : null; } catch (e) { return null; } }
addEventListener('pagehide', () => { if (saveT) saveNow(); });
// 이지모드: 켜면 선택지에 숨은 비용(언론·측근 위험·유산 방향, 결단력·감점) 점선 표를 보여 준다. 지금은 꺼 둔다.
// 켤 때는 sim.js의 EASY도 같이 바꾸고 node src/sim.js로 등급 기준선을 다시 맞춘다.
const EASY = false;
// 개발자 메뉴는 주소 끝에 ?dev 를 붙여 연 경우에만 보인다 (한 번 열면 이 브라우저에 기억, ?dev=0 으로 끔)
const DEV = (() => {
  try {
    const q = new URLSearchParams(location.search).get('dev');
    if (q !== null) { if (q === '0') localStorage.removeItem('unsu-dev'); else localStorage.setItem('unsu-dev', '1'); }
    return localStorage.getItem('unsu-dev') === '1';
  } catch (e) { return /[?&]dev(=1)?(&|$)/.test(location.search); }
})();

function ym(w) { const d = dateOf(w); return `${d.getFullYear()}년 ${d.getMonth() + 1}월`; }
function monthOfTerm(w) { return Math.min(endQ(S) * 3, Math.floor(w * 7 / 30.44) + 1); }
function setHTML(id, h) { const e = $(id); if (e && e.__h !== h) { e.innerHTML = h; e.__h = h; } }
function chips(d) {
  const vis = Object.entries(d || {}).filter(([k, n]) => n && VIS.includes(k)).map(([k, n]) => `<span class="chip ${n > 0 ? 'up' : 'dn'}">${NAMES[k]} ${n > 0 ? '+' : ''}${n}</span>`);
  // 주가·집값은 좋고 나쁨을 가르지 않고 회색 칩에 % 변화만 적는다
  const mk = Object.entries(d || {}).filter(([k, n]) => n && MK_NAME[k]).map(([k, n]) => `<span class="chip mkc">${MK_NAME[k]} ${n > 0 ? '▲' : '▼'}${Math.abs(n).toFixed(1)}%</span>`);
  return vis.concat(mk).join('');
}
// 선택지 버튼에 붙는 예상 효과: 오르면 파랑, 내리면 빨강 (국정 기록의 수치 칩과 같은 색), 운에 따라 갈리면 노랑
// 화살표 개수는 폭(1~2 · 3~7 · 8 이상)을 뜻한다. 숨은 지표는 이지모드(EASY)에서만 점선 배지로 방향을 알려 준다.
const FX_MID = [1.5, 4.5, 9.5, 15.5];
function fxNet(str, lean, side) {
  const a = {};
  for (const { k, s: sg, lv } of parseFx(str || '')) a[k] = (a[k] || 0) + sg * FX_MID[lv];
  if (lean) a.sup = (a.sup || 0) + (lean === S.lean ? 3 : -2);
  if (side) a.sup = (a.sup || 0) + side * 1.5; // 딜레마에서 국정 기조를 지키면 +, 접으면 − (엔진 focusAdj)
  // 엔진의 ripple과 같은 조건: 곳간이 빈 채 돈을 쓰면, 불황 속에 긴축하면 경제가 더 깎인다
  if ((a.bud || 0) <= -RIPPLE_MIN && S.v.bud < 20) a.eco = (a.eco || 0) - 4.5;
  else if ((a.bud || 0) >= RIPPLE_MIN && (a.wel || 0) <= 0 && S.v.eco < 35) a.eco = (a.eco || 0) - 1.5;
  // 경제처럼 다른 지표로 번지는 힘이 큰 지표는 폭을 키워 보여 준다 (엔진 BADGE_W)
  for (const [k, m] of Object.entries(BADGE_W)) if (a[k]) a[k] *= m;
  return a;
}
// 결과가 운에 달린 선택은 가장 좋은 경우와 가장 나쁜 경우를 미리 굴려 본다 (게임 상태는 건드리지 않는다)
function outcomes(c) {
  if (!c.x) return [c.fx].concat(c.alt || []);
  return [0, 0.9999].map(x => {
    const o = c.x(JSON.parse(JSON.stringify(S)), () => x);
    return o && o.fx !== undefined ? o.fx : c.fx;
  });
}
// 배지 하나가 지표 하나: 짧은 이름 + 화살표 1~3개(폭).
// 방향은 색(오름 파랑, 내림 빨강)과 화살표 방향(↑ ↓) 두 가지로 알린다. 배지 바탕은 연한 색.
// 운에 따라 갈리면 노란 '운' 배지. 순서는 오름 → 운 → 내림.
const FX_SHORT = { sup: '지지율', eco: '경제', wel: '민생', sec: '안보', asm: '국회', bud: '살림' };
const FX_SIZE = ['조금', '꽤', '크게'];
const H_SHORT = { med: '언론', cro: '측근 위험', leg: '유산' };
const FX_ARROW = {
  u: '<svg viewBox="0 0 10 13"><path d="M5 12V2M1.5 5.5L5 2l3.5 3.5"/></svg>',
  d: '<svg viewBox="0 0 10 13"><path d="M5 1v10M1.5 7.5L5 11l3.5-3.5"/></svg>'
};
function fxArrows(c) {
  const side = S.cur && EV[S.cur] ? focusSide(S, EV[S.cur], c) : 0;
  const nets = outcomes(c).map(f => fxNet(f, c.lean, side));
  const capped = S.v.sup >= supCeil(S);
  const groups = { u: [], m: [], d: [] };
  for (const k of VIS) {
    const vals = nets.map(a => a[k] || 0);
    const up = vals.some(x => x > 0), dn = vals.some(x => x < 0);
    if (!up && !dn) continue;
    if (up && dn) {
      const say = `${NAMES[k]}: 운에 따라 오르거나 내림`;
      groups.m.push(`<span class="fb m" title="${say}"><span class="fn">${FX_SHORT[k]}</span><span class="fl" aria-hidden="true">운</span><span class="sr">${say}</span></span>`);
      continue;
    }
    const big = Math.max(...vals.map(Math.abs));
    const n = big < 3 ? 1 : big < 8 ? 2 : 3;
    const dir = up ? 'u' : 'd';
    const maybe = vals.some(x => x === 0);
    const cap = k === 'sup' && up && capped;
    const say = `${NAMES[k]} ${FX_SIZE[n - 1]} ${up ? '오름' : '내림'}${maybe ? ' (그대로일 수도 있음)' : ''}${cap ? ' · 지금 성적으로는 더 오르기 어렵다' : ''}${BADGE_W[k] ? ' · 세수와 민생으로 번져 영향이 커서 한 단계 크게 표시' : ''}`;
    const bars = `<span class="far" aria-hidden="true">${FX_ARROW[dir].repeat(n)}</span>`;
    groups[dir].push(`<span class="fb ${dir}${maybe ? ' maybe' : ''}${cap ? ' cap' : ''}" title="${say}"><span class="fn">${FX_SHORT[k]}</span>${bars}<span class="sr">${say}</span></span>`);
  }
  // 숨은 지표(언론·측근·유산)와 점수에 붙는 대가(결단력·감점): 점선 테두리, 화살표 하나로 방향만 (이지모드에서만)
  const hid = [];
  if (EASY) {
  const hb = (cls, name, dir, say) => `<span class="fb h ${cls}" title="${say}"><span class="fn">${name}</span>${dir ? `<span class="far" aria-hidden="true">${FX_ARROW[dir]}</span>` : ''}<span class="sr">${say}</span></span>`;
  const hnet = {};
  for (const f of outcomes(c)) for (const { k, s: sg } of parseFx(f || '')) if (!VIS.includes(k)) (hnet[k] ??= new Set()).add(sg);
  for (const [k, n] of HIDDEN) {
    const sg = hnet[k];
    if (!sg) continue;
    if (sg.size > 1) { hid.push(hb('m', H_SHORT[k], '', `숨은 지표 ${n}: 운에 따라 오르거나 내림`)); continue; }
    const up = sg.has(1), good = k === 'cro' ? !up : up;
    hid.push(hb(good ? 'u' : 'd', H_SHORT[k], up ? 'u' : 'd', `숨은 지표 ${n} ${up ? '오름' : '내림'} (폭은 퇴임 때 공개)`));
  }
  if (c.ev) hid.push(hb('d', '결단력', 'd', '결정을 피하는 선택: 결단력 점수가 깎인다'));
  if (c.pen) hid.push(hb('d', `감점 ${c.pen}`, '', `최종 점수에서 ${c.pen}점을 뺀다`));
  }
  // 주가·집값: 회색 배지에 방향만. 집값은 오르든 내리든 너무 크게 움직이면 민심이 나빠진다
  for (const { k, s: sg, lv } of parseFx(c.mk || '')) {
    const dir = sg > 0 ? 'u' : 'd', n = lv >= 2 ? 2 : 1;
    const say = `${MK_NAME[k]} ${lv >= 2 ? '크게 ' : ''}${sg > 0 ? '오름' : '내림'}`;
    hid.push(`<span class="fb mkb" title="${say}"><span class="fn">${k === 'stk' ? '주가' : '집값'}</span><span class="far" aria-hidden="true">${FX_ARROW[dir].repeat(n)}</span><span class="sr">${say}</span></span>`);
  }
  // 지지층 결속(지지층 청구서): 보이는 지표는 아니지만 거절의 대가가 눈에 보이게 따로 붙인다
  if (c.coh) {
    const up = c.coh > 0, n = Math.abs(c.coh) >= 10 ? 2 : 1, dir = up ? 'u' : 'd';
    const say = `지지층 결속 ${n > 1 ? '꽤' : '조금'} ${up ? '오름' : '내림'}`;
    groups[dir].push(`<span class="fb ${dir}" title="${say}"><span class="fn">결속</span><span class="far" aria-hidden="true">${FX_ARROW[dir].repeat(n)}</span><span class="sr">${say}</span></span>`);
  }
  // 상시 정책 반응 사건: 이 선택이 곧 있을 표결(결과)에 미치는 영향
  if (c.pb) {
    const up = c.pb > 0, n = Math.abs(c.pb) >= 0.15 ? 2 : 1, dir = up ? 'u' : 'd', pol = PO[(EV[S.cur] || {}).pol], nm = pol && !pol.bill ? '성과' : '통과';
    const say = `${nm} 확률 ${n > 1 ? '꽤' : '조금'} ${up ? '오름' : '내림'}`;
    groups[dir].push(`<span class="fb ${dir}" title="${say}"><span class="fn">${nm} 확률</span><span class="far" aria-hidden="true">${FX_ARROW[dir].repeat(n)}</span><span class="sr">${say}</span></span>`);
  }
  // 미래 세대 부담(지지층 청구서): 사건 본문에 대놓고 적힌 대가라 이지모드가 아니어도 보여 준다. 금액은 퇴임 때 공개
  if (c.fut) { const n = c.fut >= 20 ? 2 : 1, say = `미래 세대 부담 ${n > 1 ? '크게' : '조금'} 늘어남 (금액은 퇴임 때 공개)`;
    groups.d.push(`<span class="fb d" title="${say}"><span class="fn">미래 부담</span><span class="far" aria-hidden="true">${FX_ARROW.u.repeat(n)}</span><span class="sr">${say}</span></span>`); }
  const all = [...groups.u, ...groups.m, ...groups.d, ...hid];
  return all.length ? `<span class="fxr">${all.join('')}</span>` : '';
}
const ARTC = {};
function sceneBox(sc) {
  const art = ART[sc.k] ? (ARTC[sc.k] ??= ART[sc.k]()) : null;
  const pic = sc.img ? `<img src="${esc(sc.img)}" alt="${esc(sc.t)}">` : art ? `<div class="art">${art}</div>` : `<div class="ph"><span class="mu sm">이미지 자리</span><b>${esc(sc.t)}</b></div>`;
  return `<figure class="scene" data-scene="${esc(sc.k)}">${pic}</figure>`;
}

// ---------- 시작 ----------
function renderStart() {
  stop();
  const past = store.get();
  app.className = 'wrap';
  app.innerHTML = `
  <section class="hero">
    <p class="kicker">가상 정치 시뮬레이션</p>
    <h1>운수대통</h1>
    <div class="hero-art">${sceneBox({ k: 'title', t: '눈을 뜬 아침, 햇살이 드는 국회의사당' })}</div>
    <p class="lede">여느 때처럼 잠들었던 밤이 지나고, 눈을 떠 보니 낯선 천장이 보인다. 머리맡에는 ‘대외비’ 도장이 찍힌 보고서가 쌓여 있고, 문밖에서 누군가 “대통령님, 일어나셨습니까?” 하고 묻는다. 어찌 된 영문인지 모르지만, 당신이 이 나라의 대통령이 되어 있다.</p>
    <p class="lede">준비할 시간도, 고를 수 있는 상황도 없다. 5년 동안 시간은 멈추지 않고, 결정의 순간은 예고 없이 찾아온다.</p>
    <button class="primary" id="go">취임하기</button>
    <button class="ghost gstart" data-open-gloss>정치 용어 단어장 보기</button>
    <p class="fine">한 판 10~15분 · 국명·인물·정당은 모두 가상입니다 · 모르는 정치 용어는 단어장에서 찾아볼 수 있습니다</p>
  </section>
  <section class="memorial">
    <h2>역대 대통령 기념관</h2>
    ${past.length ? `<ol class="mem">${past.map(p => `<li><span class="g g-${esc(p.grade)}">${esc(p.grade)}</span><span><b>${esc(p.name)}</b>${p.party ? ' · ' + esc(p.party) : ''} · ${esc(p.title)}</span><span class="mu">${esc(p.date)}</span></li>`).join('')}</ol>` : '<p class="mu">아직 임기를 마친 대통령이 없다. 이 브라우저에서 마친 임기가 여기에 남는다.</p>'}
  </section>`;
  $('go').onclick = () => { S = newGame((Math.random() * 2 ** 31) | 0); S.no = store.count() + 1; S.recent = recentEvents(); view = 'inaug'; save(); render(); };
}

// ---------- 취임 ----------
function renderInaug() {
  const sc = SCENARIOS[S.sc];
  app.className = 'wrap';
  app.innerHTML = `
  <section class="inaug">
    <p class="kicker">눈 떠 보니 제${20 + S.no}대 대통령</p>
    <h1>${esc(sc.t)}, 당신이 취임한다</h1>
    <div class="cards">
      <div class="card"><span class="mu">국정 상황</span><b>${esc(sc.t)}</b><p>${esc(sc.d)}</p></div>
      <div class="card"><span class="mu">출발 지지율</span><b class="big">${S.v.sup}%</b><p>당선 직후의 기대감이다.</p></div>
      <div class="card"><span class="mu">국회</span><b>${S.minority ? '야당이 더 많다' : '여당이 더 많다'}</b><p>가장 큰 야당은 ${esc(S.opp)}이다.</p></div>
    </div>
    <div class="form">
      <div class="leanf"><span class="lbl" id="lean-l">지지층 성향</span>
        <div class="seg" role="radiogroup" aria-labelledby="lean-l">${[['c', '보수', '성장·안보·시장을 앞세운다'], ['p', '진보', '복지·분배·개혁을 앞세운다']].map(([k, l, d]) => `<button type="button" role="radio" data-lean="${k}" aria-checked="${S.lean === k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div>
        <p class="sm mu">내 지지층과 같은 쪽 결정을 내리면 지지층이 환호하고, 반대쪽이면 실망한다. 가장 큰 야당도 반대 성향 정당이 된다.</p></div>
      <div><label for="pname">대통령 이름</label><input id="pname" maxlength="8" placeholder="한지윤" autocomplete="off"></div>
      <div><label for="pparty">소속 정당 이름</label><input id="pparty" maxlength="10" placeholder="${S.lean === 'c' ? '든든한율당' : '함께한율당'}" autocomplete="off"></div>
    </div>
    <h2 class="tq">취임사의 기조를 고르면 임기가 시작된다</h2>
    <div class="tones">${TONES.map((t, i) => `<button class="choice" data-t="${i}"><b>${t.l}</b><span>${t.d}</span>${fxArrows({ fx: t.fx })}</button>`).join('')}</div>
  </section>`;
  app.querySelectorAll('[data-lean]').forEach(b => b.onclick = () => {
    if (S.lean === b.dataset.lean) return;
    const nm = $('pname').value, pt = $('pparty').value;
    setLean(S, b.dataset.lean); save(); render();
    $('pname').value = nm; $('pparty').value = pt;
    app.querySelector(`[data-lean="${S.lean}"]`).focus();
  });
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const nm = ($('pname').value.trim() || '한지윤').slice(0, 8);
    const pt = ($('pparty').value.trim() || $('pparty').placeholder).slice(0, 10);
    begin(S, nm, pt, +b.dataset.t);
    view = 'game'; save(); render(); play(); update();
  });
}

// 지표 막대: 줄면 붉은 잔상이, 늘면 초록 잔상이 먼저 보이고 막대가 따라간다
function updBars() {
  const box = $('g-bars');
  if (!box.firstChild) box.innerHTML = STATS.map(([k, n]) => `<div class="bar" data-k="${k}"><span>${n}</span><span class="bt"><i></i><b></b></span><span class="bv"></span></div>`).join('');
  STATS.forEach(([k]) => {
    const row = box.querySelector(`[data-k="${k}"]`), v = S.v[k];
    const tr = row.querySelector('i'), fill = row.querySelector('b');
    const old = row.__v;
    row.classList.toggle('warn', v < 25);
    row.classList.toggle('crit', v < 25);
    row.querySelector('.bv').textContent = v;
    if (old === v) return;
    row.__v = v;
    clearTimeout(row.__t);
    if (old == null) { tr.style.transition = fill.style.transition = 'none'; tr.style.width = fill.style.width = v + '%'; return; }
    if (v < old) {
      row.classList.remove('gain'); row.classList.add('loss');
      fill.style.transition = 'width .2s ease-out'; fill.style.width = v + '%';
      tr.style.transition = 'none'; tr.style.width = Math.max(old, parseFloat(tr.style.width) || 0) + '%';
      row.__t = setTimeout(() => { tr.style.transition = 'width .7s ease-in'; tr.style.width = v + '%'; }, 550);
    } else {
      row.classList.remove('loss'); row.classList.add('gain');
      tr.style.transition = 'width .15s ease-out'; tr.style.width = v + '%';
      fill.style.transition = 'width .8s ease-in-out .45s'; fill.style.width = v + '%';
    }
  });
}

// ---------- 게임 화면 ----------
function renderGame() {
  app.className = 'game';
  app.innerHTML = `
  <div class="topbar"><div class="tb">
    <span class="logo">운수대통</span>
    <span class="mon"><b id="t-mon"></b><small>개월째</small></span>
    <span class="when"><span id="t-when"></span><span class="prog"><i id="t-prog"></i></span></span>
    <div class="ctl">
      <button id="c-play" class="dark"></button>
      ${[1, 2, 4, 8].map(x => `<button class="sp" data-s="${x}">${x}×</button>`).join('')}
      <button id="c-ff">다음 결정까지 »</button>
      <button id="c-auto">자동 결정</button>
      <button class="glb" data-open-gloss>단어장</button>
      <button id="c-quit">나가기</button>
    </div>
  </div></div>
  <div class="heldbar" id="heldbar" hidden></div>
  <div class="cols">
    <aside class="col">
      <section class="pcard">
        <div class="pstrip"><span>대통령 신원 기록 · 제${20 + S.no}대</span><span>${START.getFullYear()}</span></div>
        <div class="pbody">
          <div class="ptop"><div class="avatar" aria-hidden="true">${esc(S.name.slice(0, 1))}</div><h2>${esc(S.name)}</h2></div>
          <dl>
            <dt>소속</dt><dd>${esc(S.party)}</dd>
            <dt>나이</dt><dd>${S.prof.age}세</dd>
            <dt>출신</dt><dd>${esc(S.prof.home)}</dd>
            <dt>학력</dt><dd>${esc(S.prof.edu)}</dd>
            <dt>취임 상황</dt><dd>${esc(SCENARIOS[S.sc].t)}</dd>
            <dt>지지층</dt><dd>${linkTerms(esc(S.lean === 'c' ? '보수' : '진보'))} 성향</dd>
            <dt>지지층 결속</dt><dd id="g-coh"></dd>
          </dl>
          <p class="sm mu plean">지지층과 성향이 맞는 결정을 내리면 지지율이 더 오르고, 반대로 가면 실망한 지지층이 떠난다. 결정 창에서 "우리 지지층"이 반기는지 확인할 수 있다. 지지층이 내미는 청구서를 거절하면 결속이 흔들려 중간선거와 국회 표결이 어려워진다.</p>
        </div>
      </section>
      <section class="box statbox"><div class="bh"><h3>국정 지표</h3><span class="mu sm">0~100</span></div><div id="g-bars"></div>
        <details><summary>지표는 무엇을 뜻하나요?</summary><p class="sm mu">지표는 서로 얽혀 있다. 지지율은 경제, 민생, 나라 살림 같은 성적표를 따라 움직이고, 나라 살림이나 경제가 무너지면 좋은 소식이 와도 크게 오르지 못한다. 나라 살림이 30 아래로 내려가면 빚 이자가 경제를 끌어내린다. 지지율이 석 달 동안 두 번 연속 5% 아래면 임기가 끝난다. 국회 관계와 지지율이 좋을수록 법안이 잘 통과된다. 오른쪽 아래 ? 버튼에 더 자세한 설명이 있다. 언론 관계, 측근 리스크, 역사적 유산은 숫자가 숨어 있다가 퇴임 때 공개된다. 그 사이에는 아래 '숨은 기류'${EASY ? '와 선택지의 점선 표' : ''}로 분위기만 짐작할 수 있다.</p></details>
      </section>
      <section class="box mkbox"><div class="bh"><h3>시장</h3><span class="mu sm">지지율에도 번진다</span></div><div id="g-mk"></div></section>
      <section class="box"><div class="bh"><h3>숨은 기류</h3><span class="mu sm">숫자는 퇴임 때 공개</span></div><ul class="hint" id="g-hint"></ul></section>
      <section class="box tword"><div class="bh"><h3>오늘의 정치 용어</h3><span class="mu sm" id="g-wc"></span></div><div id="g-word"></div></section>
    </aside>
    <div class="col">
      <div id="g-scene"></div>
      <section class="box"><div class="bh"><h3>국정 기조</h3><span class="mu sm">언제든 바꿀 수 있다</span></div>
        <div class="focus" id="g-focus"></div><p class="sm mu" id="g-focus-d"></p></section>
      <section class="box"><div class="bh"><h3>국정 기록</h3><span class="mu sm">최근 순</span></div><ol class="feed" id="g-feed"></ol></section>
    </div>
    <aside class="col">
      <section class="box"><div class="bh"><h3>상시 정책</h3><span class="mu sm" id="g-pass"></span></div><div class="pol" id="g-pol"></div></section>
      <section class="box"><h3>다가오는 일정</h3><ul class="ppl" id="g-cal"></ul></section>
      <section class="box"><div class="bh"><h3>국정의 사람들</h3><span class="mu sm">지표에 따라 태도가 바뀐다</span></div><ul class="ppl" id="g-ppl"></ul></section>
      <section class="box"><div class="bh"><h3>이웃 나라 정상</h3><span class="mu sm">안보·외교에 따라</span></div><ul class="ppl" id="g-lead"></ul></section>
    </aside>
  </div>
  <div class="modal" id="modal" hidden></div>`;
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { spd = +b.dataset.s; ff = false; play(); update(); });
  $('c-play').onclick = () => { running ? stop() : play(); update(); };
  $('c-ff').onclick = () => { ff = true; play(); update(); };
  $('c-auto').onclick = () => { auto = !auto; autoKey = null; update(); };
  $('c-quit').onclick = () => { stop(); S = null; view = 'start'; save(); render(); };
  update();
}

// 시장 칸: 율스피(석 달 변화)와 새벌 집값(1년 변화), 그리고 지금 지지율 기준선에 주는 영향
function spark(a, cls) {
  const W = 120, H = 30, lo = Math.min(...a), hi = Math.max(...a), sp = hi - lo || 1;
  const d = a.map((v, i) => `${i ? 'L' : 'M'}${(i * W / Math.max(1, a.length - 1)).toFixed(1)} ${(H - 3 - (v - lo) / sp * (H - 6)).toFixed(1)}`).join('');
  return `<svg class="spk ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
}
function mkBox() {
  const m = S.mk; if (!m) return '';
  const mm = mkMood(S), pc = x => `${x >= 0 ? '▲' : '▼'}${Math.abs(x).toFixed(1)}%`;
  const eff = x => Math.abs(x) < 0.5 ? '<span class="mu">영향 거의 없음</span>' : `<b class="${x > 0 ? 'up' : 'dn'}">지지율 ${x > 0 ? '+' : ''}${x.toFixed(1)}</b>`;
  const st = mkChg(S, 'stk', 13), hy = mkChg(S, 'hom', 52), wk = mkChg(S, 'stk', 1);
  return `<div class="mkr"><div><span class="mkn">${linkTerms('율스피')}</span><b class="mkv">${m.stk.toLocaleString('en-US')}</b><span class="mkd ${wk >= 0 ? 'up' : 'dn'}">${pc(wk)}</span></div>${spark(m.sh.slice(-53), 'stk')}
    <p class="sm">석 달 새 <b>${pc(st)}</b> · ${eff(mm.stk)}</p></div>
  <div class="mkr"><div><span class="mkn">새벌 ${linkTerms('집값')}</span><b class="mkv">${m.hom.toFixed(1)}</b><span class="mu sm">취임 때 100</span></div>${spark(m.hh.slice(-53), 'hom')}
    <p class="sm">1년 새 <b>${pc(hy)}</b> · ${eff(mm.hom)}</p></div>
  <details><summary>주가와 집값은 지지율과 어떻게 이어지나요?</summary><p class="sm mu">율스피는 한율의 가상 종합주가지수다. 하루하루는 조금씩만 움직이고, 몇 달씩 이어지는 오름세나 내림세를 탄다. 경기가 좋고 안보가 안정되면 오름세로, 경기가 꺾이거나 나라 살림이 바닥나면 내림세로 돌아선다. 결정과 사건은 그날 주가를 조금 움직이고, 그 뒤 흐름의 방향을 바꾼다. 석 달 새 주가가 오르면 지지율이 조금 받쳐지고, 크게 빠지면 개인 투자자들의 원성으로 더 크게 깎인다. 집값은 보통 1년에 0~6%쯤 오른다. 5% 넘게 오르면 집 없는 사람들이, 3% 넘게 떨어지면 집 가진 사람들이 등을 돌린다. 집값에는 몇 년 단위의 오르내림이 있어, 한번 오르기 시작하면 한동안 더 오르다가 너무 비싸지면 꺾인다. 주가가 크게 빠지면 몇 달 뒤 집값도 따라 꺾인다. 정책은 그 흐름을 몇 달에 걸쳐 바꾼다. 선택지의 회색 '주가' '집값' 표는 시장이 움직일 방향이다.</p></details>`;
}

// 국정 기조 설명: 엔진의 FOCUS_FX에서 만든다
const FOCUS_NAME = { eco: '경제', wel: '민생·복지', sec: '안보·외교', asm: '국회 관계', bud: '나라 살림', sup: '지지율', coh: '지지층 결속' };
const FOCUS_D = Object.fromEntries(Object.entries(FOCUS_FX).map(([f, fx]) => [f, '석 달마다 ' + Object.entries(fx).map(([k, n]) => `${FOCUS_NAME[k]} ${n > 0 ? '+' : ''}${n}`).join(', ')]));
function rel(v, words) { return v >= 60 ? words[0] : v >= 40 ? words[1] : v >= 25 ? words[2] : words[3]; }

function update() {
  if (view !== 'game' || !S) return;
  if (S.phase === 'end') return finishUp();
  const w = S.week;
  $('t-mon').textContent = monthOfTerm(w);
  $('t-when').textContent = `${ym(w)} · ${S.name} · ${S.party}`;
  $('t-prog').style.width = (w / (endQ(S) * 13) * 100) + '%';
  $('c-play').textContent = running ? '⏸ 일시정지' : '▶ 계속';
  app.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', running && !ff && +b.dataset.s === spd));
  $('c-ff').classList.toggle('on', ff && running);
  $('c-auto').classList.toggle('on', auto);
  updBars();
  setHTML('g-mk', mkBox());
  setHTML('g-hint', HIDDEN.map(([k, n]) => {
    const H = HINTS[k], lv = S.hb && S.hb[k] !== undefined ? S.hb[k] : hintLv(k, S.h[k]);
    return `<li class="${H.bad[lv] ? 'bad' : 'ok'}"><span>${n}</span><b>${H.w[lv]}</b></li>`;
  }).join('') + futHint());
  const coh = S.coh ?? COH0;
  setHTML('g-coh', `<span class="${coh < 35 ? 'adn' : ''}">${cohWord(coh)}</span> <span class="mu sm">${coh}</span>`);
  setHTML('g-scene', sceneBox(scene(S)));
  setHTML('g-focus', PRIORITIES.map(([k, n]) => `<button data-f="${k}" class="${S.focus === k ? 'on' : ''}">${n}</button>`).join(''));
  $('g-focus-d').textContent = FOCUS_D[S.focus] || '';
  const pc = Math.round(passChance(S) * 100);
  // 상시 정책: 고르기 → 사건 → 결과 → 사건 → 다시 고르기 (엔진 s.cyc)
  const cy = S.cyc, over = cy && cy.st === 'ev2' && noMoreEv(S);
  const wait = !cy ? '' : over ? '임기 중 더는 고를 수 없다' : cy.st === 'ev2' ? '다음 사건 뒤에 다시 고를 수 있다' : cy.st === 'vote' ? '곧 결과가 나온다' : '다음 사건 뒤에 결과가 나온다';
  $('g-pass').textContent = `${wait || '정책 하나를 고를 수 있다'} · 법안 통과 확률 ${pc}%`;
  setHTML('g-pol', POLICIES.map(p => {
    const mine = cy && cy.id === p.id, bill = S.bills.find(b => b.id === p.id);
    const pend = !!bill || (mine && cy.st === 'ev1'), left = cdLeft(S, p.id);
    const dis = !policyReady(S, p.id) || S.phase !== 'run';
    const st = bill ? (p.bill ? '국회 표결 기다리는 중' : '결과 기다리는 중') : pend ? '사건 기다리는 중' : left && !over ? `${left}주 뒤부터 다시 쓸 수 있다` : cy ? '지금은 고를 수 없다' : p.bill ? `국회 통과 필요 · ${pc}%` : `성과를 낼 확률 ${Math.round(policyChance(S, p.id) * 100)}%`;
    // 결과 표시는 이번에 고른 정책에만, 다시 고를 수 있게 되면 지운다 (S.res는 다른 사건이 참고하므로 남겨 둔다)
    const rs = mine && !pend && S.res && S.res[p.id];
    const tag = rs ? `<i class="rt">${p.bill ? (rs === 'ok' ? '가결됨' : '부결됨') : rs === 'ok' ? '성과 있음' : '성과 없음'}</i>` : '';
    return `<button class="pb${rs ? ' r-' + rs : ''}" data-pol="${p.id}" ${dis ? 'disabled' : ''}>${tag}<b>${p.l}</b><span>${p.d}</span>${fxArrows(p)}<em class="${pend ? 'pend' : ''}">${st}</em></button>`;
  }).join(''));
  setHTML('g-feed', S.feed.slice(0, 60).map(f => `<li class="k-${f.kind}" data-n="${f.n || 0}"><span class="fw">${ym(f.w).replace('년 ', '.').replace('월', '')}</span><div><p>${linkTerms(esc(f.t))}</p>${f.sub ? `<small>${linkTerms(esc(f.sub))}</small>` : ''}${chips(f.d) ? `<div class="cs">${chips(f.d)}</div>` : ''}</div></li>`).join(''));
  setHTML('g-ppl', [
    ['국무총리', S.staff.pm, rel(S.v.wel, ['든든한 버팀목', '무난함', '사퇴설 솔솔', '경질 압박'])],
    ['비서실장', S.staff.chief, S.h.cro >= 60 ? '구설이 끊이지 않음' : S.h.cro >= 40 ? '실세로 불림' : '충직함'],
    [`여당 대표 · ${S.party}`, S.staff.rulingLead, rel(S.v.sup, ['대통령과 한 몸', '협조적', '거리두기 시작', '공개 비판'])],
    [`야당 대표 · ${S.opp}`, S.staff.oppLead, rel(S.v.asm, ['대화 상대', '견제', '냉랭함', '전면 투쟁'])]
  ].map(([r, n, t]) => `<li><b>${esc(n)}</b><span class="mu sm">${esc(r)}</span><span class="sm">${esc(t)}</span></li>`).join(''));
  setHTML('g-lead', LEADERS.map(([r, n], i) => `<li><b>${n}</b><span class="mu sm">${r}</span><span class="sm">${i === 3 ? rel(S.v.sec, ['대화 신호', '탐색전', '도발 위협', '군사 긴장']) : rel(S.v.sec + (i === 1 ? -8 : 4), ['우호적', '실리 외교', '불편한 관계', '갈등 고조'])}</span></li>`).join(''));
  const cal = [];
  // 중간선거는 8분기(91주 뒤)가 시작되고 2~6주 뒤에 온다. 날짜가 잡히면 그 주로, 그 전에는 어림으로 센다
  if (!S.f.midterm_done) {
    const mp = S.pends.find(p => p.id === 'midterm');
    cal.push(['중간선거', S.cur === 'midterm' ? '지금 결정할 차례' : mp ? `${Math.max(0, mp.at - w)}주 남음` : `약 ${Math.max(1, 95 - w)}주 남음`]);
  }
  // 개헌 뒤 대선은 16분기(195주 뒤)가 시작되고 2~6주 뒤, 재선 뒤 2기 총선은 24분기(299주 뒤) 시작 2~6주 뒤
  for (const [id, n, at, on] of [['reelect', '대통령 선거', 199, S.f.amend && !S.f.re_done], ['midterm2', '2기 총선', 303, S.f.re_win && !(S.used2 || []).includes('midterm2')]]) {
    if (!on) continue;
    const pp = S.pends.find(p => p.id === id);
    cal.push([n, S.cur === id ? '지금 결정할 차례' : pp ? `${Math.max(0, pp.at - w)}주 남음` : `약 ${Math.max(1, at - w)}주 남음`]);
  }
  S.bills.forEach(b => cal.push([PO[b.id].hd + (PO[b.id].bill ? ' 표결' : ' 결과'), `${Math.max(0, b.at - w)}주 뒤 · ${PO[b.id].bill ? '통과' : '성과'} 확률 ${Math.round(b.p * 100)}%`]));
  cal.push([S.f.amend && !S.f.re_done ? '1기 임기 종료' : '임기 종료', `${endQ(S) * 13 - w}주 남음`]);
  setHTML('g-cal', cal.map(([a, b]) => `<li><b>${esc(a)}</b><span class="sm mu">${esc(b)}</span></li>`).join(''));
  updWord();
  renderModal();
  announce();
}

// 새 국정 기록 중 결정 결과와 돌발 사건은 상단 알림으로 띄운다
let seenN = null;
function announce() {
  const top = S.feed[0] ? S.feed[0].n || 0 : 0;
  if (seenN === null || top < seenN) { seenN = top; return; }
  const fresh = S.feed.filter(f => (f.n || 0) > seenN).reverse();
  seenN = top;
  fresh.forEach(f => {
    if (f.kind === 'dec') toast('', '결정 결과', f.t, f.sub, f.d);
    if (f.kind === 'shock' || (f.kind === 'minor' && Object.values(f.d).some(n => Math.abs(n) >= 6))) {
      const net = Object.entries(f.d).filter(([k]) => VIS.includes(k)).reduce((a, [, n]) => a + n, 0);
      const fx = net > 0 ? 'bump' : 'shake';
      toast('shock' + (net > 0 ? ' good' : ''), '돌발 사건', f.t, '', f.d);
      const li = $('g-feed').querySelector(`[data-n="${f.n}"]`);
      if (li) { li.classList.remove('shake', 'bump'); void li.offsetWidth; li.classList.add(fx); }
      Object.entries(f.d).forEach(([k, n]) => {
        if (Math.abs(n) < 6) return;
        const row = $('g-bars').querySelector(`[data-k="${k}"]`);
        const c = n > 0 ? 'bump' : 'shake';
        if (row) { row.classList.remove('shake', 'bump'); void row.offsetWidth; row.classList.add(c); setTimeout(() => row.classList.remove(c), 1300); }
      });
    }
  });
}
function toast(cls, kick, t, sub, d) {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + cls;
  el.innerHTML = `<span class="tk">${esc(kick)}</span><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${chips(d) ? `<div class="cs">${chips(d)}</div>` : ''}`;
  box.prepend(el);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 3800);
  setTimeout(() => el.remove(), 4700);
}

function renderModal() {
  const m = $('modal'), hb = $('heldbar');
  if (S.phase !== 'event') { m.hidden = true; m.__id = null; hb.hidden = true; held = false; return; }
  if (held) {
    m.hidden = true; m.__id = null;
    setHTML('heldbar', `<span class="hl">보류 중인 결정</span><b>${esc(EV[S.cur].t)}</b><span class="mu sm">결정하기 전까지 시간이 멈춰 있다</span><button id="ev-resume" class="primary">다시 보기</button>`);
    hb.hidden = false;
    return;
  }
  hb.hidden = true;
  const key = S.cur + '@' + S.week + (auto ? 'a' : '');
  if (m.__id === key) return;
  m.__id = key;
  const e = EV[S.cur];
  const body = evBody(e, S);
  const ts = termsIn([e.t, body, ...e.ch.map(c => c.l)].join(' '));
  m.innerHTML = `<article class="ev" role="dialog" aria-modal="true" aria-labelledby="ev-t">
    <div class="bhead"><span class="tag${e.dilemma ? ' dl' : ''}">${esc(e.tag || '보고')}</span><span class="mu sm">대통령 긴급 보고 · ${ym(S.week)}</span><span class="evbtns"><button class="evgloss" data-open-gloss title="모르는 단어를 단어장에서 찾아본다" aria-label="단어장에서 단어 찾기"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button><button class="hold" id="ev-hold" title="창을 잠시 치운다. 시간은 계속 멈춰 있다.">보류</button></span></div>
    ${(sc => sc ? `<div class="evart">${sceneBox(sc)}</div>` : '')(evScene(S.cur))}
    <h2 id="ev-t">${esc(e.t)}</h2><p class="body">${linkTerms(esc(body))}</p>
    ${ts.length ? `<details class="evterms"><summary>이 보고에 나온 정치 용어 ${ts.length}개</summary><ul>${ts.map(i => `<li>${termBtn(i, GW[i].w)} ${firstSentence(GW[i].d)}</li>`).join('')}</ul></details>` : ''}
    ${voicesBox(S.cur)}
    ${e.dilemma ? dilemmaBar(e) : ''}
    <div class="choices${e.dilemma ? ' dlm' : ''}">${e.ch.map((c, i) => `<button class="choice" data-c="${i}"><span class="cl">${esc(c.l)}${focusMark(e, c)}</span>${c.d ? `<span class="cd">${esc(c.d)}</span>` : ''}${e.dilemma ? dropLine(e, c) : ''}${fxArrows(c)}${reactLine(S.cur, i, c)}</button>`).join('')}</div>
    ${auto ? '<p class="sm mu">자동 결정이 켜져 있다. 잠시 뒤 무작위로 고른다.</p>' : ''}
  </article>`;
  m.hidden = false;
  // 선택지에 손을 올리면 그 선택을 반기는 목소리와 반발하는 목소리가 표시된다
  const vs = m.querySelectorAll('.voices li');
  const mark = i => vs.forEach((li, k) => { const r = i == null ? 0 : voiceReact(S.cur, i)[k] || 0; li.classList.toggle('pos', r > 0); li.classList.toggle('neg', r < 0); });
  m.querySelectorAll('.choice').forEach(b => {
    b.onmouseenter = b.onfocus = () => mark(+b.dataset.c);
    b.onmouseleave = b.onblur = () => mark(null);
  });
  $('ev-hold')?.focus({ preventScroll: true });
}

// ---------- 딜레마: 하나만 채택 ----------
function focusName() { return (PRIORITIES.find(p => p[0] === (S.curFocus || S.focus)) || [])[1]; }
function dilemmaBar(e) {
  const f = S.curFocus || S.focus, mine = e.ch.find(c => c.k === f);
  return `<p class="dlbar"><b>${e.ch.length}개 안 중 하나만 채택할 수 있다.</b> 고르지 않은 안은 버려진다.${mine ? ` 지금 내 국정 기조는 '${esc(focusName())}'. 기조에 맞는 안은 '${esc(mine.s || mine.l)}'이다.` : ''}</p>`;
}
function focusMark(e, c) { return focusSide(S, e, c) > 0 ? `<em class="mine">내 기조</em>` : ''; }
function dropLine(e, c) {
  const rest = e.ch.filter(x => x !== c).map(x => x.s || x.l);
  const side = focusSide(S, e, c);
  return `<span class="drop"><i>버리는 것</i>${esc(rest.join(' · '))}${side < 0 ? ` <b>· '${esc(focusName())}' 기조를 접는다</b>` : ''}</span>`;
}

// ---------- 이해관계자 목소리 ----------
// voices.js의 '+0 -1' 꼴을 {0: 1, 1: -1}로 바꾼다
// 미래 세대 부담: 금액은 숨기고 분위기만
function futHint() {
  const f = S.fut || 0, w = f <= 0 ? '거의 없음' : f < 25 ? '쌓이기 시작' : f < 50 ? '무거워짐' : '청년층이 분노';
  return `<li class="${f >= 25 ? 'bad' : 'ok'}"><span>미래 세대 부담</span><b>${w}</b></li>`;
}
function voiceReact(id, i) {
  const o = {};
  for (const t of ((VOICES[id] || {}).c || [])[i]?.split(/\s+/) || []) { const m = t.match(/^([+-])(\d)$/); if (m) o[+m[2]] = m[1] === '+' ? 1 : -1; }
  return o;
}
function voicesBox(id) {
  const vo = VOICES[id];
  if (!vo) return '';
  return `<section class="voices"><h3>이 결정을 둘러싼 목소리</h3><ul>${vo.v.map(([who, say]) => `<li><b>${esc(who)}</b><span>“${linkTerms(esc(say))}”</span></li>`).join('')}</ul></section>`;
}
// 선택지 아래 한 줄: 누가 반기고 누가 반발하는지. 지지층의 반응은 선택지의 성향(lean)으로 정해진다.
function reactLine(id, i, c) {
  const vo = VOICES[id], r = voiceReact(id, i);
  const pos = [], neg = [];
  if (c.lean) (c.lean === S.lean ? pos : neg).push('우리 지지층');
  else if (c.coh < 0) neg.push('우리 지지층');
  if (vo) Object.entries(r).forEach(([k, n]) => vo.v[k] && (n > 0 ? pos : neg).push(vo.v[k][0]));
  if (!pos.length && !neg.length) return '';
  const part = (cls, word, names) => names.length ? `<span class="rx ${cls}"><i>${word}</i>${esc(names.join(', '))}</span>` : '';
  return `<span class="rxs">${part('pos', '반김', pos)}${part('neg', '반발', neg)}</span>`;
}

function decide(i) {
  if (!S || S.phase !== 'event') return;
  clearTimeout(autoT); autoKey = null; held = false;
  choose(S, i);
  if (ff) ff = false;
  save(); update();
}

// ---------- 시간 ----------
let loop = null, lastT = 0;
function play() { running = true; lastT = performance.now(); if (!loop) loop = setInterval(step, 50); }
function stop() { running = false; clearInterval(loop); loop = null; }
// 탭을 숨기면 시간을 멈췄다가 돌아오면 다시 흐르게 한다 (숨긴 사이 브라우저가 타이머를 늦추면 돌아왔을 때 밀린 주가 한꺼번에 흐르던 문제)
let visRun = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (running && view === 'game') { visRun = true; stop(); saveNow(); } }
  else if (visRun) { visRun = false; if (S && S.phase !== 'end' && view === 'game' && $('help').hidden && $('gloss').hidden) play(); update(); }
});
function step() {
  const now = performance.now(); acc += now - lastT; lastT = now;
  if (!S || S.phase === 'end') return;
  if (S.phase === 'event') {
    acc = 0;
    const k = S.cur + '@' + S.week;
    if (auto && !held && autoKey !== k) { autoKey = k; clearTimeout(autoT); autoT = setTimeout(() => { if (S && S.phase === 'event') decide(Math.floor(Math.random() * EV[S.cur].ch.length)); }, 1600); }
    return;
  }
  const per = ff ? 25 : 650 / spd;
  let n = 0;
  while (acc >= per && S.phase === 'run' && n < 20) { acc -= per; tick(S); n++; }
  if (n) { save(); update(); }
}

// ---------- 퇴임 ----------
function finishUp() {
  stop();
  if (!S.saved) {
    S.saved = true;
    const d = new Date();
    saveRecent(S.used);
    store.add({ name: S.name, party: S.party, grade: S.result.grade, title: S.result.title, date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` });
  }
  // 임기 마지막 알림이 등급 제목을 가리지 않게 걷어 낸다
  $('toasts').innerHTML = '';
  view = 'end'; save(); render(); window.scrollTo({ top: 0 });
}
function percentile(t) { let i = 0; while (i < 100 && QUANT[i + 1] <= t) i++; return Math.max(1, 100 - i); }
// 퇴임 화면: 무엇을 바꿨다면 등급이 달라졌을까
const YEAR = q => `${Math.min(Math.ceil(endQ(S) / 4), Math.floor((q - 1) / 4) + 1)}년 차`;
function adviceBox() {
  const A = advice(S);
  const head = A.over ? '임기를 끝까지 채우면 등급부터 달라진다.'
    : A.next ? `<b>${A.next}등급</b>까지 <b>${A.gap}점</b> 모자랐다.`
    : '최고 등급이다. 그래도 아래를 바꿨다면 점수가 더 올랐다.';
  const pt = x => x ? `<span class="apt">+${x.toFixed(1)}점</span>` : '<span class="apt n">팁</span>';
  const moves = A.moves.map(m => `<li>${pt(m.pts)}<div><b>${esc(m.t)}</b> <span class="mu sm">${YEAR(m.q)}</span><p>'${esc(m.mine)}' 대신 '${esc(m.alt)}'${josa(m.alt, '을를').slice(-1)} 골랐다면</p>${m.up.length || m.dn.length ? `<small>${m.up.length ? `좋아졌을 것: ${esc(m.up.join(', '))}` : ''}${m.up.length && m.dn.length ? ' · ' : ''}${m.dn.length ? `<span class="adn">나빠졌을 것: ${esc(m.dn.join(', '))}</span>` : ''}</small>` : ''}</div></li>`).join('');
  const tips = A.tips.map(x => `<li>${pt(x.pts)}<div><p>${esc(x.t)}</p></div></li>`).join('');
  return `<section class="advice"><h3>등급을 바꿨을 선택</h3><p class="agap">${head}</p>
    ${moves ? `<ol class="alist">${moves}</ol>` : ''}${tips ? `<ul class="alist">${tips}</ul>` : ''}
    <p class="mu sm">점수 공식으로 거꾸로 따져 본 어림값이다. 운과 그 뒤에 이어진 사건은 빼고 셈했다. 어느 쪽이 옳다는 뜻이 아니라, 이 게임의 점수로 따졌을 때의 차이다. 무엇을 얻으면 무엇을 내주는지 보고 다음 판에 다르게 골라 보자.</p>
    <button class="primary" id="again2">이번엔 다르게, 다시 도전</button></section>`;
}
// 퇴임 화면: 지지층 청구서를 들어주며 다음 세대에 넘긴 빚
function billBox() {
  const ds = S.debts || [], f = S.fut || 0;
  if (!ds.length) return `<section class="billx none"><h3>당신이 남긴 청구서</h3><p>지지층의 청구서를 하나도 다음 세대로 넘기지 않았다. 대신 지지층 결속은 <b>${S.coh ?? COH0}</b>${(S.coh ?? COH0) < 50 ? '까지 흔들렸다' : '을 지켰다'}.</p></section>`;
  return `<section class="billx"><h3>당신이 남긴 청구서</h3>
    <p class="bigbill">2040년 청년 1인당 <b>${perYouth(f).toLocaleString()}만 원</b></p>
    <ul>${ds.map(d => `<li><span>${esc(d.t)} <span class="mu sm">${YEAR(d.q)} · ${esc(d.l)}</span></span><b>${d.fut}조 원</b></li>`).join('')}</ul>
    <p class="mu sm">지지층이 원해서 들어준 결정이 남긴 빚 ${f}조 원을 2040년 청년(19~34세, 가상 인구 ${YOUTH_2040}만 명)이 나눠 갚는다고 셈한 값이다. 당장 지지율은 올랐지만, 그 값은 표를 던질 수 없던 다음 세대에게 넘어갔다. 거절하면 같은 편에서 등을 돌린다. 현실의 대통령도 이 사이에서 줄을 탄다.</p></section>`;
}
function renderEnd() {
  const R = S.result, P = R.score.parts;
  // 탄핵·사임으로 끝난 판은 임기를 채운 판들과 점수로 줄 세우지 않는다
  const top = S.over ? null : percentile(R.score.total);
  app.className = 'wrap';
  const parts = [['임기 평균 지표', P.avg, Math.round(W_AVG * 100)], ['퇴임 지지율', P.final, 20], ['역사적 유산', P.leg, Math.round(W_LEG * 100)], ['위기 대응', P.crisis, 15], ['결단력', P.resolve, 10]]
    .map(([n, v, w]) => `<div class="bar wide"><span>${n} <em>×${w}%</em></span><span class="bt"><b style="width:${Math.round(v)}%"></b></span><span class="bv">${Math.round(v)}</span></div>`).join('');
  app.innerHTML = `
  <section class="end">
    <div class="verdict">
      <div class="grade g-${R.grade}">${R.grade}</div>
      <div>
        <p class="kicker">${esc(S.party)} · 제${20 + S.no}대 대통령 ${esc(S.name)} · ${S.over === 'impeached' ? '탄핵으로 임기 중단' : S.over ? '임기 중 사임' : S.f.re_lose ? '재선 실패로 4년 만에 퇴임' : S.f.re_win ? '재선, 8년 임기 만료' : '임기 만료'}</p>
        <h1>${esc(R.title)}</h1>
        <p class="rank">${top ? `효과를 보고 고르기도, 감으로 고르기도 한 가상 대통령들 중 <b>상위 ${top}%</b>` : '임기를 채우지 못해 순위에 오르지 못했다'} · 종합 ${R.score.total}점</p>
      </div>
    </div>
    <div class="story">${R.summary.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    ${billBox()}
    ${adviceBox()}
    <p class="gend">지금까지 알게 된 정치 용어 <b>${knownCount()}</b>개 / ${GW.length}개 <button class="ghost" data-open-gloss>단어장 보기</button></p>
    <div class="actions"><button class="primary" id="copy">결과 복사</button><button class="ghost" id="again">다시 하기</button><span id="copied" class="mu" role="status"></span></div>
    <div class="endgrid">
      <div><h3>지지율 추이</h3>${chart()}</div>
      <div><h3>점수 구성</h3>${parts}${P.pen ? `<p class="mu sm">감점 ${P.pen}점 (개혁 회피·공약 파기)</p>` : ''}${P.fut ? `<p class="mu sm">미래 세대 부담 −${P.fut}점 (${S.fut}조 원)</p>` : ''}
        <h3>숨은 지표</h3><ul class="hid">${HIDDEN.map(([k, n]) => `<li><span>${n}</span><b>${S.h[k]}</b></li>`).join('')}<li><span>지지층 결속</span><b>${S.coh ?? COH0}</b></li></ul>
        ${S.mk ? `<h3>임기 중 시장</h3><ul class="hid"><li><span>율스피</span><b>${S.mk.stk.toLocaleString('en-US')}</b><small class="mu">취임 때 ${S.mk.s0.toLocaleString('en-US')} · ${S.mk.stk >= S.mk.s0 ? '+' : ''}${Math.round((S.mk.stk / S.mk.s0 - 1) * 100)}%</small></li><li><span>새벌 집값</span><b>${S.mk.hom.toFixed(1)}</b><small class="mu">취임 때 100 · ${S.mk.hom >= 100 ? '+' : ''}${Math.round(S.mk.hom - 100)}%</small></li></ul>` : ''}</div>
    </div>
  </section>`;
  $('again').onclick = $('again2').onclick = () => { S = null; view = 'start'; save(); render(); };
  $('copy').onclick = async () => {
    const txt = `[운수대통] ${R.grade}등급 · ${R.title}\n${R.summary.join(' ')}\n${S.fut ? `내가 남긴 청구서: 2040년 청년 1인당 ${perYouth(S.fut).toLocaleString()}만 원\n` : ''}${top ? `상위 ${top}%` : '임기 중 퇴진'}`;
    try { await navigator.clipboard.writeText(txt); $('copied').textContent = '복사했다'; } catch (e) { $('copied').textContent = '복사가 막혔다. 위 글을 직접 선택해 복사하세요.'; }
  };
}
function chart() {
  const pts = [S.v0.sup, ...S.hist.map(h => h.sup)];
  const E = endQ(S), W = 600, H = 200, px = i => 30 + i * (W - 50) / E, py = v => H - 24 - v * (H - 44) / 100;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join('');
  const grid = [0, 25, 50, 75, 100].map(v => `<line x1="30" x2="${W - 20}" y1="${py(v)}" y2="${py(v)}" class="gl"/><text x="24" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const yrs = Array.from({ length: Math.ceil(E / 4) }, (_, i) => i + 1).map(y => `<text x="${px(y * 4 - 2)}" y="${H - 6}" text-anchor="middle">${E > 20 ? y : y + '년 차'}</text>`).join('');
  const mark = (q, n) => S.hist.length >= q ? `<line x1="${px(q)}" x2="${px(q)}" y1="10" y2="${H - 24}" class="ml"/><text x="${px(q) + 4}" y="18" class="ml-t">${n}</text>` : '';
  const mid = mark(8, '중간선거') + (S.f.amend ? mark(16, '대선') : '') + (S.f.re_win ? mark(24, '총선') : '');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="분기별 지지율">${grid}${yrs}${mid}<path d="${d}" class="ln"/><circle cx="${px(pts.length - 1)}" cy="${py(pts.at(-1))}" r="4" class="dot"/><text x="${px(pts.length - 1)}" y="${py(pts.at(-1)) - 10}" text-anchor="middle" class="lt">${pts.at(-1)}%</text></svg>`;
}

function render() {
  if (view === 'start') return renderStart();
  if (view === 'inaug') return renderInaug();
  if (view === 'end') return renderEnd();
  renderGame();
}
// ---------- 도움말 ----------
const T = (term, desc, game) => `<div class="term"><dt>${term}</dt><dd>${desc}${game ? `<span class="ingame">게임에서는 ${game}</span>` : ''}</dd></div>`;
const HELP = `
<div class="hhead"><h2 id="help-t">도움말</h2><button class="hclose" id="help-x" aria-label="도움말 닫기">닫기</button></div>
<nav class="hnav">${[['h-how', '게임 방법'], ['h-stat', '지표'], ['h-words', '정치 용어']].map(([i, n]) => `<a href="#${i}" data-jump="${i}">${n}</a>`).join('')}</nav>
<div class="hbody">
<section id="h-how"><h3>게임 방법</h3>
<ol class="steps">
<li><b>시간이 흐른다.</b> 1주씩 저절로 흐른다. 위쪽 버튼으로 멈추거나 1~8배로 빠르게 할 수 있다. "다음 결정까지"를 누르면 다음 결정 전까지 빨리 감는다.</li>
<li><b>결정의 순간이 온다.</b> 석 달에 한두 번 긴급 보고가 뜬다. 하나를 고르기 전까지 시간이 멈춘다. 선택지마다 오를 지표는 파란 표, 내릴 지표는 빨간 표로 붙는다. 오르면 ↑, 내리면 ↓ 화살표가 붙고, 화살표가 많을수록(1~3개) 폭이 크다. 경제는 세수와 민생으로 번져 다른 지표보다 영향이 커서, 같은 폭이라도 화살표를 한 단계 크게 보여 준다. 노란 '운' 표는 운에 따라 오르거나 내린다는 뜻이고, 테두리만 있는 표는 그대로일 수도 있다는 뜻이다. ${EASY ? '점선 표는 숨은 지표(언론·측근 위험·유산)나 점수에 붙는 대가(결단력·감점)로, 방향만 알려 주고 폭은 퇴임 때 드러난다. ' : '숨은 지표(언론·측근 위험·유산)에 미치는 영향은 표에 나오지 않는다. '}공짜인 선택은 거의 없다. 오른쪽 위 "보류"를 누르면 창을 잠시 치우고 화면을 살펴볼 수 있다. 시간은 여전히 멈춰 있고, 위쪽 "다시 보기"로 돌아온다. "자동 결정"을 켜면 알아서 고른다.</li>
<li><b>정책은 한 번에 하나씩.</b> 오른쪽 상시 정책 12개 중 하나를 고르면 나머지는 잠긴다. 사건을 하나 처리하고 나면 결과가 나오고, 사건을 하나 더 처리하면 다시 고를 수 있다. 한 번 쓴 정책은 6개월에서 1년 뒤에 다시 쓸 수 있다. 법안은 국회 관계가 좋을수록 통과될 확률이 높다. 가끔은 고른 정책을 둘러싼 사건이 터지는데, 이때 내린 결정이 결과를 바꾼다.</li>
<li><b>국정 기조를 정한다.</b> 석 달마다 기조마다 다른 효과가 붙는다. 경제는 직접 오르는 폭은 작지만 세수와 민생으로 번지고, 민생·안보는 지지율이 조금 붙는 대신 나라 살림이 든다. 국회는 돈이 들지 않고 지지층 결속이 단단해진다. 형편에 맞춰 바꾸는 편이 좋다.</li>
<li><b>사소한 일도 일어난다.</b> 옛 미담이 발굴되거나 말실수가 퍼지는 일은 고를 수 없다. 운도 실력이다.</li>
<li><b>지표는 서로 얽혀 있다.</b> 경기가 좋으면 세금이 더 걷히고, 시간이 지나면 서민 살림도 나아진다. 나라 곳간이 비면 빚 이자가 경제를 짓누르고 복지와 국방 예산이 깎인다. 지지율은 이런 성적표를 따라가서, 성적이 나쁜데 반짝 오른 지지율은 오래 버티지 못한다. 석 달마다 국정 기록에 그 흐름이 정리된다.</li>
<li><b>흐름은 굴러간다.</b> 지표가 좋을수록 좋은 소식과 기회가, 나쁠수록 그 분야의 위기와 악재가 더 자주 찾아온다. 무너지기 시작한 분야는 일찍 손봐야 한다.</li>
<li><b>모르는 말은 단어장에서.</b> 긴급 보고와 국정 기록에 밑줄 친 용어를 누르면 바로 뜻이 뜬다. 위쪽 "단어장" 버튼으로 모든 정치 용어를 찾아볼 수 있다.</li>
<li><b>5년이 지나면 평가를 받는다.</b> 개헌으로 4년 중임제가 되면 임기가 4년으로 줄고 4년 차에 대선을 치른다. 이기면 4년을 더 해 8년, 지면 4년에서 끝난다. S부터 F까지 등급, 별칭, 임기 요약문이 나온다. 지지율이 바닥을 치거나 탄핵되면 일찍 끝난다.</li>
</ol></section>
<section id="h-stat"><h3>지표</h3><dl>
${T('지지율', '국민 중 대통령이 일을 잘한다고 보는 사람의 비율이다.', '경제(30%), 민생(27%), 나라 살림(15%), 안보(12%), 언론 관계, 국회 관계를 합친 성적표를 향해 움직인다. 주가가 석 달 새 오르거나 빠지면, 집값이 1년 새 크게 오르거나 떨어지면 성적표가 따라 오르내린다. 취임 첫해에는 기대감이 얹히고, 4년 차부터는 피로감이 쌓인다. 나라 살림·경제·민생 중 하나라도 무너지면 지지율에 천장이 생긴다. 석 달 동안 두 번 연속 5% 아래로 떨어지면 물러나야 한다.')}
${T('경제', '일자리, 성장, 수출처럼 나라 경기가 얼마나 좋은지를 합친 점수다.', '나라 살림이 바닥나거나 안보가 불안하거나 국회가 마비되면 저절로 깎인다. 경제가 좋으면 주가와 집값도 오르는 편이다.')}
${T('율스피·새벌 집값', '율스피는 한율 증시 전체의 주가를 묶은 가상 주가지수다. 새벌 집값은 수도 새벌의 아파트값을 취임 때 100으로 놓고 잰 지수다.', '왼쪽 "시장" 칸에 나온다. 주가가 석 달 새 크게 빠지면 지지율이 깎이고, 집값은 너무 오르거나 너무 떨어지면 지지율이 깎인다.')}
${T('민생·복지', '서민들의 살림살이와 나라가 어려운 사람을 얼마나 돕는지를 뜻한다.', '시간을 두고 경제를 따라간다. 나라 곳간이 비면 복지가 줄어든다.')}
${T('안보·외교', '나라를 지키는 힘과 다른 나라와의 관계다.')}
${T('국회 관계', '국회, 특히 야당과 얼마나 대화가 되는지를 뜻한다.', '법안 통과 확률이 주로 이 지표로 정해지고, 지지율도 조금 보탠다. 지지율이 낮으면 여당부터 등을 돌려 조금씩 떨어진다.')}
${T('나라 살림', '정부가 쓸 수 있는 돈의 여유다. 세금을 더 걷으면 오르고, 돈을 풀면 내려간다.', '경제가 좋으면 저절로 채워지고, 나쁘면 줄어든다. 30 아래로 내려가면 빚 이자가 경제를 끌어내리고, 15 아래면 신용등급이 강등된다.')}
${T('숨은 지표 3개', '언론 관계, 측근 리스크(측근이 사고를 칠 위험), 역사적 유산(먼 훗날의 평가)은 숫자가 보이지 않다가 퇴임 때 공개된다.', '왼쪽 "숨은 기류"에 분위기가 말로 나오고, 분위기가 바뀌면 국정 기록에 소문처럼 한 줄 남는다. 역사적 유산은 최종 점수의 10%를 차지한다.')}
</dl></section>
<section id="h-words"><h3>정치 용어</h3>
<p>정치·경제·외교 용어 ${GLOSSARY.length}개를 <b>단어장</b>에 모아 두었다. 찾아보기, 분류별 보기, ㄱㄴㄷ 순으로 보기를 할 수 있다. 아는 단어는 "알았어요"를 눌러 표시해 두면 얼마나 익혔는지 셀 수 있다.</p>
<p>게임 중 긴급 보고와 국정 기록에서 <span class="gt gt-demo">밑줄 친 단어</span>를 누르면 그 자리에서 뜻을 볼 수 있다.</p>
<button class="primary" data-open-gloss>단어장 열기</button></section>
<p class="sm mu">게임 속 나라, 정당, 인물은 모두 가상이다. 정치 상식 설명은 이해를 돕기 위해 쉽게 줄여 쓴 것이다.</p>
</div>`;
// 도움말과 단어장은 같은 방식으로 열린다: 열려 있는 동안 시간을 멈추고, 모두 닫히면 다시 흐른다
let ovRun = false;
function ovOpen(el) {
  if ($('help').hidden && $('gloss').hidden) { ovRun = running && view === 'game'; if (ovRun) { stop(); update(); } }
  el.hidden = false;
}
function ovClose(el) {
  el.hidden = true;
  if ($('help').hidden && $('gloss').hidden && ovRun) { ovRun = false; if (S && S.phase !== 'end' && view === 'game') { play(); update(); } }
}
function openHelp() {
  const h = $('help');
  if (!h.innerHTML) h.innerHTML = `<div class="hpanel" role="dialog" aria-modal="true" aria-labelledby="help-t">${HELP}</div>`;
  hidePop();
  ovOpen(h);
  $('help-x').focus();
}
function closeHelp() { ovClose($('help')); $('helpbtn').focus(); }
$('helpbtn').onclick = openHelp;
$('help').addEventListener('click', e => {
  if (e.target.id === 'help' || e.target.id === 'help-x') return closeHelp();
  const j = e.target.closest('[data-jump]');
  if (j) { e.preventDefault(); const hb = $('help').querySelector('.hbody'), t = document.getElementById(j.dataset.jump); if (hb && t) hb.scrollTop = t.offsetTop - 4; }
});

// ---------- 정치 용어 단어장 ----------
const GW = GLOSSARY, GCAT = Object.fromEntries(GLOSS_CATS);
const known = {
  s: (() => { try { return new Set(JSON.parse(localStorage.getItem('unsu-words') || '[]')); } catch (e) { return new Set(); } })(),
  has(i) { return this.s.has(GW[i].w); },
  toggle(i) {
    const w = GW[i].w;
    this.s.has(w) ? this.s.delete(w) : this.s.add(w);
    try { localStorage.setItem('unsu-words', JSON.stringify([...this.s])); } catch (e) {}
  }
};
const catTag = c => `<span class="gcat c-${c}">${GCAT[c]}</span>`;
const knownCount = () => GW.filter(g => known.s.has(g.w)).length;
const firstSentence = d => { const k = d.indexOf('다. '); return k < 0 ? d : d.slice(0, k + 2); };

// 본문에서 용어 찾기: 너무 흔하거나 뜻이 갈리는 말은 밑줄을 치지 않는다
const NOLINK = new Set(['대통령', '정부', '갈등', '재난', '정상', '이자', '의원', '수입', '검사', '보도', '주둔', '사이버', '연금', '핵', '무역', '지명', '실세', '이용권', '곳간', '%p', '퍼센트포인트', '수도 이전', '이민']);
const GUARD = { '정당': '(?![한하성])', '경기': '(?!도)', '중도': '(?!금)', '재정': '(?!비)', '임기': '(?!응변)' };
const GUARD_PRE = { '사면': '(?<!인)', '여야': '(?<![가-힣])' };
const TERM_OF = new Map();
GW.forEach(g => [g.w, ...g.al].forEach(t => { if (!NOLINK.has(t) && t.length >= 2 && !TERM_OF.has(t)) TERM_OF.set(t, g.i); }));
const TERM_RE = new RegExp([...TERM_OF.keys()].sort((a, b) => b.length - a.length).map(t => (GUARD_PRE[t] || '') + t.replace(/[.*+?^${}()|[\]\\%]/g, '\\$&') + (GUARD[t] || '')).join('|'), 'g');
const termBtn = (i, label) => `<button type="button" class="gt${known.has(i) ? ' k' : ''}" data-g="${i}" title="${GW[i].w} 뜻 보기">${label}</button>`;
const LINKC = new Map();
// 이미 이스케이프된 글에서 용어마다 처음 나온 곳에만 밑줄을 친다
function linkTerms(h) {
  let out = LINKC.get(h);
  if (out !== undefined) return out;
  const seen = new Set();
  out = h.replace(TERM_RE, m => { const i = TERM_OF.get(m); if (seen.has(i)) return m; seen.add(i); return termBtn(i, m); });
  if (LINKC.size > 600) LINKC.clear();
  LINKC.set(h, out);
  return out;
}
function termsIn(t) { return [...new Set([...t.matchAll(TERM_RE)].map(m => TERM_OF.get(m[0])))].slice(0, 6); }

// 게임 화면 왼쪽: 한 달에 하나씩 바뀌는 오늘의 용어 (아직 모르는 단어 먼저)
function updWord() {
  const pool = GW.filter((g, i) => !known.has(i)), list = pool.length ? pool : GW;
  const g = list[(Math.floor(S.week / 4) * 37 + (S.no || 0) * 11) % list.length];
  $('g-wc').textContent = `알게 된 단어 ${knownCount()} / ${GW.length}`;
  setHTML('g-word', `${pool.length ? '' : '<p class="sm gdone">단어장의 모든 단어를 알게 됐다! 복습해 보자.</p>'}
    <div class="twh"><b>${g.w}</b>${catTag(g.c)}</div>
    <p class="sm">${g.d}</p><p class="gex sm"><span>예</span>${g.ex}</p>${g.g ? `<p class="ingame sm">게임에서는 ${g.g}</p>` : ''}
    <div class="gpa">${knowBtn(g.i)}<button class="ghost" data-open-gloss>단어장 전체 보기</button></div>`);
}
const knowBtn = i => `<button class="gknow${known.has(i) ? ' on' : ''}" data-know="${i}" aria-pressed="${known.has(i)}">${known.has(i) ? '✓ 알게 된 단어' : '알았어요'}</button>`;

// 밑줄 친 용어를 누르면 뜨는 작은 설명 창
let popFor = null;
function showPop(i, anchor) {
  const g = GW[i], p = $('gpop');
  p.dataset.i = i;
  p.innerHTML = `<div class="gph"><b>${g.w}</b>${catTag(g.c)}<button class="gx" data-pop-x aria-label="닫기">×</button></div>
    <p>${g.d}</p><p class="gex"><span>예</span>${g.ex}</p>${g.g ? `<p class="ingame">게임에서는 ${g.g}</p>` : ''}
    <div class="gpa">${knowBtn(i)}<button class="ghost" data-open-gloss="${i}">단어장에서 보기</button></div>`;
  p.hidden = false;
  const r = anchor.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  const x = Math.min(Math.max(8, r.left - 12), innerWidth - pw - 8);
  let y = r.bottom + 8;
  if (y + ph > innerHeight - 8) y = Math.max(8, r.top - ph - 8);
  p.style.left = x + 'px'; p.style.top = y + 'px';
  popFor = anchor;
  p.querySelector('.gknow').focus({ preventScroll: true });
}
function hidePop(back) { const p = $('gpop'); if (p.hidden) return; p.hidden = true; if (back && popFor && popFor.isConnected) popFor.focus({ preventScroll: true }); popFor = null; }

// 단어장 창
const CHO = 'ㄱㄱㄴㄷㄷㄹㅁㅂㅂㅅㅅㅇㅈㅈㅊㅋㅌㅍㅎ';
const choOf = w => { const c = w.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : '기타'; };
const GSORT = [...GW].sort((a, b) => (choOf(a.w) === '기타') - (choOf(b.w) === '기타') || a.w.localeCompare(b.w, 'ko'));
let gq = '', gc = 'all', gonly = false;
const card = g => `<article class="gw c-${g.c}${known.has(g.i) ? ' k' : ''}" id="gw-${g.i}">
  <div class="gwh"><div class="gwt"><h4>${g.w}</h4>${g.al.length ? `<span class="gal">${g.al.join(' · ')}</span>` : ''}</div>${catTag(g.c)}</div>
  <p class="gd">${g.d}</p><p class="gex"><span>예</span>${g.ex}</p>${g.g ? `<p class="ingame"><span>게임에서는</span>${g.g}</p>` : ''}
  <div class="gwf">${knowBtn(g.i)}</div></article>`;
function glossProg() {
  const n = knownCount();
  $('gl-count').innerHTML = `알게 된 단어 <b>${n}</b> / ${GW.length}`;
  $('gl-bar').style.width = (n / GW.length * 100) + '%';
}
function glossList() {
  const q = gq.trim().replace(/\s+/g, ' ');
  const hit = GSORT.filter(g => (gc === 'all' || g.c === gc) && (!gonly || !known.has(g.i)) &&
    (!q || g.w.includes(q) || g.al.some(a => a.includes(q)) || g.d.includes(q) || g.ex.includes(q)));
  // 이름이 똑같은 단어, 이름에 들어 있는 단어, 뜻풀이에만 나오는 단어 순으로 보여 준다
  const rank = g => g.w === q || g.al.includes(q) ? 0 : g.w.includes(q) || g.al.some(x => x.includes(q)) ? 1 : 2;
  if (q) hit.sort((a, b) => rank(a) - rank(b));
  const groups = [];
  hit.forEach(g => { const k = q ? '' : choOf(g.w); const last = groups.at(-1); if (last && last[0] === k) last[1].push(g); else groups.push([k, [g]]); });
  $('gl-idx').innerHTML = q ? `<span class="mu sm">“${esc(q)}” 찾은 단어 ${hit.length}개</span>` :
    groups.map(([k]) => `<button data-cho="${k}">${k}</button>`).join('');
  $('gl-list').innerHTML = hit.length ? groups.map(([k, gs]) => `${k ? `<h3 id="gi-${k}"><span>${k}</span><em>${gs.length}</em></h3>` : ''}<div class="gws">${gs.map(card).join('')}</div>`).join('')
    : `<p class="gempty">${gonly && !q && gc === 'all' ? '모르는 단어가 하나도 없다. 대단하다!' : '찾는 단어가 없다. 다른 말로 찾아보거나 "전체"를 눌러 보세요.'}</p>`;
  $('gl-cats').querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', b.dataset.cat === gc));
  $('gl-cats').querySelector('[data-only]').classList.toggle('on', gonly);
  glossProg();
}
function openGloss(i) {
  const g = $('gloss');
  if (!g.innerHTML) {
    g.innerHTML = `<div class="hpanel gpanel" role="dialog" aria-modal="true" aria-labelledby="gloss-t">
    <div class="hhead ghead"><div class="gtitle"><span class="gicon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5c-.8 0-1.5.5-1.5 1.2V5.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5.5 1.5 1.2V5.5z" fill="currentColor"/></svg></span><div><h2 id="gloss-t">정치 용어 단어장</h2><p class="gsub">게임에 나오는 정치·경제·외교 용어를 쉽게 풀었다. 아는 단어는 "알았어요"로 표시해 두자.</p></div></div><button class="hclose" id="gloss-x">닫기</button></div>
    <div class="gtools">
      <div class="gtop"><label class="gsearch"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><input id="gl-q" type="search" placeholder="모르는 단어를 찾아보세요 (예: 특검, 추경, 동맹)" autocomplete="off" aria-label="단어 찾기"></label>
      <div class="gprog"><span id="gl-count"></span><span class="prog"><i id="gl-bar"></i></span></div></div>
      <div class="gchips" id="gl-cats">${[['all', '전체'], ...GLOSS_CATS].map(([k, n]) => `<button data-cat="${k}" class="c-${k}"><i></i>${n}</button>`).join('')}<button data-only class="gonly">아직 모르는 단어만</button></div>
      <nav class="gidx" id="gl-idx" aria-label="ㄱㄴㄷ 순으로 가기"></nav>
    </div>
    <div class="hbody gbody" id="gl-list"></div></div>`;
    $('gl-q').addEventListener('input', e => { gq = e.target.value; glossList(); $('gl-list').scrollTop = 0; });
  }
  hidePop();
  ovOpen(g);
  if (!$('help').hidden) $('help').hidden = true;
  if (i != null) { gq = ''; gc = 'all'; gonly = false; $('gl-q').value = ''; }
  glossList();
  if (i != null) {
    const c = $('gw-' + i), list = $('gl-list');
    if (c) { list.scrollTop = c.offsetTop - list.offsetTop - 8; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
    c?.querySelector('.gknow')?.focus({ preventScroll: true });
  } else $('gl-q').focus();
}
function closeGloss() { ovClose($('gloss')); }
$('gloss').addEventListener('click', e => {
  if (e.target.id === 'gloss' || e.target.id === 'gloss-x') return closeGloss();
  const c = e.target.closest('[data-cat]'); if (c) { gc = c.dataset.cat; glossList(); $('gl-list').scrollTop = 0; return; }
  if (e.target.closest('[data-only]')) { gonly = !gonly; glossList(); $('gl-list').scrollTop = 0; return; }
  const h = e.target.closest('[data-cho]');
  if (h) { const t = document.getElementById('gi-' + h.dataset.cho), list = $('gl-list'); if (t) list.scrollTop = t.offsetTop - list.offsetTop - 4; }
});

function toggleKnown(i) {
  known.toggle(i);
  LINKC.clear();
  document.querySelectorAll(`[data-know="${i}"]`).forEach(b => b.outerHTML = knowBtn(i));
  document.querySelectorAll(`.gt[data-g="${i}"]`).forEach(b => b.classList.toggle('k', known.has(i)));
  const c = $('gw-' + i); if (c) c.classList.toggle('k', known.has(i));
  if (!$('gloss').hidden) glossProg();
  if (view === 'game' && S) updWord();
  const ge = app.querySelector('.gend b'); if (ge) ge.textContent = knownCount();
}

// 화면 어디서든: 용어 밑줄, 알았어요, 단어장 열기
document.addEventListener('click', e => {
  const t = e.target.closest('.gt[data-g]');
  if (t) { e.preventDefault(); const i = +t.dataset.g; if (!$('gpop').hidden && popFor === t) hidePop(); else showPop(i, t); return; }
  const k = e.target.closest('[data-know]'); if (k) { toggleKnown(+k.dataset.know); return; }
  const o = e.target.closest('[data-open-gloss]'); if (o) { openGloss(o.dataset.openGloss ? +o.dataset.openGloss : null); return; }
  if (e.target.closest('[data-pop-x]')) return hidePop(true);
  if (!e.target.closest('#gpop')) hidePop();
});
addEventListener('scroll', e => { if (!e.target.closest?.('#gpop')) hidePop(); }, true);
addEventListener('resize', () => hidePop());
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('gpop').hidden) return hidePop(true);
  if (!$('gloss').hidden) return closeGloss();
  if (!$('help').hidden) closeHelp();
});

// ---------- 개발자 테스트 메뉴 ----------
const DEVS = [...STATS, ...HIDDEN];
function renderDev() {
  const d = $('dev');
  if (view !== 'game' || !S || S.phase === 'end') { d.innerHTML = '<h3>개발자 테스트 메뉴 <button class="ghost" id="dev-x">닫기</button></h3><p class="note">게임을 시작한 뒤에 쓸 수 있다.</p>'; return; }
  const val = k => (k in S.v ? S.v : S.h)[k];
  d.innerHTML = `<h3>개발자 테스트 메뉴 <button class="ghost" id="dev-x">닫기</button></h3>
  <h4>지수 조정</h4>
  ${DEVS.map(([k, n]) => `<label class="dr"><span>${n}</span><input type="range" min="0" max="100" value="${val(k)}" data-dk="${k}"><b id="dv-${k}">${val(k)}</b></label>`).join('')}
  <h4>랜덤 이벤트</h4>
  <div class="db"><button class="warnbtn" id="dev-big">지수 급변 이벤트 발동</button></div>
  <select id="dev-minor" style="margin-top:6px">
    <optgroup label="지수 급변">${BIG.map(([t], i) => `<option value="big:${i}">${esc(t)}</option>`).join('')}</optgroup>
    <optgroup label="사소한 사건">${MINOR.map(([t], i) => `<option value="minor:${i}">${esc(t.replace('{stk}', 'n'))}</option>`).join('')}</optgroup>
  </select>
  <div class="db"><button id="dev-minor-go">골라서 발생</button></div>
  <h4>정기 이벤트 (결정)</h4>
  <select id="dev-ev">${EVENTS.map(e => `<option value="${e.id}">${esc(e.t)}${e.q ? '' : e.w ? '' : ' · 후속'}</option>`).join('')}</select>
  <div class="db"><button id="dev-ev-go">지금 발생</button></div>
  <p class="note">결정 창이 떠 있는 동안에는 새 결정 이벤트를 띄울 수 없다.</p>`;
}
function devAfter() { const a = $('dev-minor').value, b = $('dev-ev').value; save(); update(); renderDev(); $('dev-minor').value = a; $('dev-ev').value = b; }
if (!DEV) $('devbtn').remove();
else $('devbtn').onclick = () => { const d = $('dev'); if (d.hidden) { renderDev(); d.hidden = false; } else d.hidden = true; };
$('dev').addEventListener('input', e => {
  const k = e.target.dataset.dk; if (!k || !S) return;
  (k in S.v ? S.v : S.h)[k] = +e.target.value; $('dv-' + k).textContent = e.target.value;
  save(); update();
});
$('dev').addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'dev-x') { $('dev').hidden = true; return; }
  if (!S || view !== 'game' || S.phase === 'end') return;
  if (id === 'dev-big') { devFire(S, 'big', -1); devAfter(); }
  if (id === 'dev-minor-go') { const [kind, i] = $('dev-minor').value.split(':'); devFire(S, kind, +i); devAfter(); }
  if (id === 'dev-ev-go' && S.phase === 'run') { S.cur = $('dev-ev').value; S.phase = 'event'; held = false; devAfter(); }
});

app.addEventListener('click', e => {
  if (view !== 'game' || !S) return;
  const f = e.target.closest('[data-f]'); if (f) { S.focus = f.dataset.f; save(); update(); return; }
  const p = e.target.closest('[data-pol]'); if (p && !p.disabled) { propose(S, p.dataset.pol); save(); update(); return; }
  const c = e.target.closest('[data-c]'); if (c) return decide(+c.dataset.c);
  if (e.target.closest('#ev-hold')) { held = true; clearTimeout(autoT); autoKey = null; save(); update(); return; }
  if (e.target.closest('#ev-resume')) { held = false; save(); update(); }
});
function boot(d) {
  if (!(d && d.S)) d = loadSaved();
  if (d && d.S) { S = d.S; view = d.view || 'game'; spd = d.spd || 1; held = !!d.held; }
  render();
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
