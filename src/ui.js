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
  add(x) { try { const a = store.get(); a.unshift(x); localStorage.setItem('hanyul-presidents', JSON.stringify(a.slice(0, 30))); } catch (e) {} }
};
function save() { window.claude?.hot?.snapshot?.(() => ({ S, view, spd, held })); }

const START = new Date(2027, 4, 10);
function dateOf(w) { const d = new Date(START); d.setDate(d.getDate() + w * 7); return d; }
function ym(w) { const d = dateOf(w); return `${d.getFullYear()}년 ${d.getMonth() + 1}월`; }
function monthOfTerm(w) { return Math.min(60, Math.floor(w * 7 / 30.44) + 1); }
function setHTML(id, h) { const e = $(id); if (e && e.__h !== h) { e.innerHTML = h; e.__h = h; } }
function chips(d) {
  return Object.entries(d || {}).filter(([k, n]) => n && VIS.includes(k)).map(([k, n]) => `<span class="chip ${n > 0 ? 'up' : 'dn'}">${NAMES[k]} ${n > 0 ? '+' : ''}${n}</span>`).join('');
}
// 선택지 버튼에 붙는 예상 효과: 오르면 파랑, 내리면 빨강 (국정 기록의 수치 칩과 같은 색), 운에 갈리면 노랑, 운에 따라 갈리면 ▲▼
// 막대 칸 수는 폭(1~2 · 3~7 · 8 이상)을 뜻한다. 숨은 지표는 보여 주지 않는다.
const FX_MID = [1.5, 4.5, 9.5, 15.5];
function fxNet(str, lean) {
  const a = {};
  for (const { k, s: sg, lv } of parseFx(str || '')) a[k] = (a[k] || 0) + sg * FX_MID[lv];
  if (lean) a.sup = (a.sup || 0) + (lean === S.lean ? 3 : -2);
  // 엔진의 ripple과 같은 조건: 곳간이 빈 채 돈을 쓰면, 불황 속에 긴축하면 경제가 더 깎인다
  if ((a.bud || 0) < 0 && S.v.bud < 20) a.eco = (a.eco || 0) - 1.5;
  else if ((a.bud || 0) > 0 && (a.wel || 0) <= 0 && S.v.eco < 35) a.eco = (a.eco || 0) - 1.5;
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
// 배지 하나가 지표 하나: 짧은 이름 + 폭 막대 세 칸.
// 방향은 색(오름 파랑, 내림 빨강)과 막대 모양(오름은 오르막, 내림은 내리막) 두 가지로 알린다.
// 운에 따라 갈리면 노란 '운' 배지. 순서는 오름 → 운 → 내림.
const FX_SHORT = { sup: '지지율', eco: '경제', wel: '민생', sec: '안보', asm: '국회', bud: '살림' };
const FX_SIZE = ['조금', '꽤', '크게'];
function fxArrows(c) {
  const nets = outcomes(c).map(f => fxNet(f, c.lean));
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
    const say = `${NAMES[k]} ${FX_SIZE[n - 1]} ${up ? '오름' : '내림'}${maybe ? ' (그대로일 수도 있음)' : ''}${cap ? ' · 지금 성적으로는 더 오르기 어렵다' : ''}`;
    const bars = `<span class="fpp" aria-hidden="true">${[1, 2, 3].map(i => `<span${i <= n ? ' class="on"' : ''}></span>`).join('')}</span>`;
    groups[dir].push(`<span class="fb ${dir}${maybe ? ' maybe' : ''}${cap ? ' cap' : ''}" title="${say}"><span class="fn">${FX_SHORT[k]}</span>${bars}<span class="sr">${say}</span></span>`);
  }
  const all = [...groups.u, ...groups.m, ...groups.d];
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
    <p class="fine">한 판 10~15분 · 국명·인물·정당은 모두 가상입니다</p>
  </section>
  <section class="memorial">
    <h2>역대 대통령 기념관</h2>
    ${past.length ? `<ol class="mem">${past.map(p => `<li><span class="g g-${esc(p.grade)}">${esc(p.grade)}</span><span><b>${esc(p.name)}</b>${p.party ? ' · ' + esc(p.party) : ''} · ${esc(p.title)}</span><span class="mu">${esc(p.date)}</span></li>`).join('')}</ol>` : '<p class="mu">아직 임기를 마친 대통령이 없다. 이 브라우저에서 마친 임기가 여기에 남는다.</p>'}
  </section>`;
  $('go').onclick = () => { S = newGame((Math.random() * 2 ** 31) | 0); S.no = store.get().length + 1; view = 'inaug'; save(); render(); };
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
      <div><label for="pname">대통령 이름</label><input id="pname" maxlength="8" placeholder="한지윤" autocomplete="off"></div>
      <div><label for="pparty">소속 정당 이름</label><input id="pparty" maxlength="10" placeholder="${S.lean === 'c' ? '미래한율당' : '새날민주당'}" autocomplete="off"></div>
    </div>
    <h2 class="tq">취임사의 기조를 고르면 임기가 시작된다</h2>
    <div class="tones">${TONES.map((t, i) => `<button class="choice" data-t="${i}"><b>${t.l}</b><span>${t.d}</span>${fxArrows({ fx: t.fx })}</button>`).join('')}</div>
  </section>`;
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
          </dl>
        </div>
      </section>
      <section class="box"><div class="bh"><h3>국정 지표</h3><span class="mu sm">0~100</span></div><div id="g-bars"></div>
        <details><summary>지표는 무엇을 뜻하나요?</summary><p class="sm mu">지표는 서로 얽혀 있다. 지지율은 경제, 민생, 나라 살림 같은 성적표를 따라 움직이고, 나라 살림이나 경제가 무너지면 좋은 소식이 와도 크게 오르지 못한다. 나라 살림이 30 아래로 내려가면 빚 이자가 경제를 끌어내린다. 지지율이 석 달 동안 두 번 연속 5% 아래면 임기가 끝난다. 국회 관계와 지지율이 좋을수록 법안이 잘 통과된다. 오른쪽 아래 ? 버튼에 더 자세한 설명이 있다. 언론 관계, 측근 리스크, 역사적 유산은 숨어 있다가 퇴임 때 공개된다.</p></details>
      </section>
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

const FOCUS_D = { eco: '석 달마다 경제 +2, 나라 살림 -1', wel: '석 달마다 민생·복지 +2, 나라 살림 -1', sec: '석 달마다 안보·외교 +2, 나라 살림 -1', asm: '석 달마다 국회 관계 +2' };
function rel(v, words) { return v >= 60 ? words[0] : v >= 40 ? words[1] : v >= 25 ? words[2] : words[3]; }

function update() {
  if (view !== 'game' || !S) return;
  if (S.phase === 'end') return finishUp();
  const w = S.week;
  $('t-mon').textContent = monthOfTerm(w);
  $('t-when').textContent = `${ym(w)} · ${S.name} · ${S.party}`;
  $('t-prog').style.width = (w / 260 * 100) + '%';
  $('c-play').textContent = running ? '⏸ 일시정지' : '▶ 계속';
  app.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', running && !ff && +b.dataset.s === spd));
  $('c-ff').classList.toggle('on', ff && running);
  $('c-auto').classList.toggle('on', auto);
  updBars();
  setHTML('g-scene', sceneBox(scene(S)));
  setHTML('g-focus', PRIORITIES.map(([k, n]) => `<button data-f="${k}" class="${S.focus === k ? 'on' : ''}">${n}</button>`).join(''));
  $('g-focus-d').textContent = FOCUS_D[S.focus] || '';
  const pc = Math.round(passChance(S) * 100);
  $('g-pass').textContent = `지금 법안 통과 확률 ${pc}%`;
  setHTML('g-pol', POLICIES.map(p => {
    const pend = S.bills.some(b => b.id === p.id);
    const left = (S.cd[p.id] || 0) - w;
    const dis = pend || left > 0 || S.phase !== 'run';
    const st = pend ? '국회 표결 기다리는 중' : left > 0 ? `${left}주 뒤 다시 가능` : p.bill ? `국회 통과 필요 · ${pc}%` : '즉시 시행';
    const rs = !pend && S.res && S.res[p.id];
    const tag = rs ? `<i class="rt">${rs === 'ok' ? '가결됨' : '부결됨'}</i>` : '';
    return `<button class="pb${rs ? ' r-' + rs : ''}" data-pol="${p.id}" ${dis ? 'disabled' : ''}>${tag}<b>${p.l}</b><span>${p.d}</span>${fxArrows(p)}<em class="${pend ? 'pend' : ''}">${st}</em></button>`;
  }).join(''));
  setHTML('g-feed', S.feed.slice(0, 60).map(f => `<li class="k-${f.kind}" data-n="${f.n || 0}"><span class="fw">${ym(f.w).replace('년 ', '.').replace('월', '')}</span><div><p>${esc(f.t)}</p>${f.sub ? `<small>${esc(f.sub)}</small>` : ''}${chips(f.d) ? `<div class="cs">${chips(f.d)}</div>` : ''}</div></li>`).join(''));
  setHTML('g-ppl', [
    ['국무총리', S.staff.pm, rel(S.v.wel, ['든든한 버팀목', '무난함', '사퇴설 솔솔', '경질 압박'])],
    ['비서실장', S.staff.chief, S.h.cro >= 60 ? '구설이 끊이지 않음' : S.h.cro >= 40 ? '실세로 불림' : '충직함'],
    [`여당 대표 · ${S.party}`, S.staff.rulingLead, rel(S.v.sup, ['대통령과 한 몸', '협조적', '거리두기 시작', '공개 비판'])],
    [`야당 대표 · ${S.opp}`, S.staff.oppLead, rel(S.v.asm, ['대화 상대', '견제', '냉랭함', '전면 투쟁'])]
  ].map(([r, n, t]) => `<li><b>${esc(n)}</b><span class="mu sm">${esc(r)}</span><span class="sm">${esc(t)}</span></li>`).join(''));
  setHTML('g-lead', LEADERS.map(([r, n], i) => `<li><b>${n}</b><span class="mu sm">${r}</span><span class="sm">${i === 3 ? rel(S.v.sec, ['대화 신호', '탐색전', '도발 위협', '군사 긴장']) : rel(S.v.sec + (i === 1 ? -8 : 4), ['우호적', '실리 외교', '불편한 관계', '갈등 고조'])}</span></li>`).join(''));
  const cal = [];
  if (w < 104) cal.push(['중간선거', `${104 - w}주 남음`]);
  S.bills.forEach(b => cal.push([PO[b.id].hd + ' 표결', `${Math.max(0, b.at - w)}주 뒤 · 통과 확률 ${Math.round(b.p * 100)}%`]));
  cal.push(['임기 종료', `${260 - w}주 남음`]);
  setHTML('g-cal', cal.map(([a, b]) => `<li><b>${esc(a)}</b><span class="sm mu">${esc(b)}</span></li>`).join(''));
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
  m.innerHTML = `<article class="ev" role="dialog" aria-modal="true" aria-labelledby="ev-t">
    <div class="bhead"><span class="tag">${esc(e.tag || '보고')}</span><span class="mu sm">대통령 긴급 보고 · ${ym(S.week)}</span><button class="hold" id="ev-hold" title="창을 잠시 치운다. 시간은 계속 멈춰 있다.">보류</button></div>
    <h2 id="ev-t">${esc(e.t)}</h2><p class="body">${esc(e.b)}</p>
    <div class="choices">${e.ch.map((c, i) => `<button class="choice" data-c="${i}"><span class="cl">${esc(c.l)}</span>${fxArrows(c)}</button>`).join('')}</div>
    ${auto ? '<p class="sm mu">자동 결정이 켜져 있다. 잠시 뒤 무작위로 고른다.</p>' : ''}
  </article>`;
  m.hidden = false;
  m.querySelector('button')?.focus({ preventScroll: true });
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
    store.add({ name: S.name, party: S.party, grade: S.result.grade, title: S.result.title, date: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}` });
  }
  view = 'end'; save(); render(); window.scrollTo({ top: 0 });
}
function percentile(t) { let i = 0; while (i < 100 && QUANT[i + 1] <= t) i++; return Math.max(1, 100 - i); }
function renderEnd() {
  const R = S.result, P = R.score.parts;
  const top = percentile(R.score.total);
  app.className = 'wrap';
  const parts = [['임기 평균 지표', P.avg, 25], ['퇴임 지지율', P.final, 20], ['역사적 유산', P.leg, 20], ['위기 대응', P.crisis, 15], ['결단력', P.resolve, 10]]
    .map(([n, v, w]) => `<div class="bar wide"><span>${n} <em>×${w}%</em></span><span class="bt"><b style="width:${Math.round(v)}%"></b></span><span class="bv">${Math.round(v)}</span></div>`).join('');
  app.innerHTML = `
  <section class="end">
    <div class="verdict">
      <div class="grade g-${R.grade}">${R.grade}</div>
      <div>
        <p class="kicker">${esc(S.party)} · 제${20 + S.no}대 대통령 ${esc(S.name)} · ${S.over === 'impeached' ? '탄핵으로 임기 중단' : S.over ? '임기 중 사임' : '임기 만료'}</p>
        <h1>${esc(R.title)}</h1>
        <p class="rank">무작위로 국정을 운영한 대통령 2만 명 중 <b>상위 ${top}%</b> · 종합 ${R.score.total}점</p>
      </div>
    </div>
    <div class="story">${R.summary.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <div class="actions"><button class="primary" id="copy">결과 복사</button><button class="ghost" id="again">다시 하기</button><span id="copied" class="mu" role="status"></span></div>
    <div class="endgrid">
      <div><h3>지지율 추이</h3>${chart()}</div>
      <div><h3>점수 구성</h3>${parts}${P.pen ? `<p class="mu sm">감점 ${P.pen}점 (개혁 회피·공약 파기)</p>` : ''}
        <h3>숨은 지표</h3><ul class="hid">${HIDDEN.map(([k, n]) => `<li><span>${n}</span><b>${S.h[k]}</b></li>`).join('')}</ul></div>
    </div>
  </section>`;
  $('again').onclick = () => { S = null; view = 'start'; save(); render(); };
  $('copy').onclick = async () => {
    const txt = `[운수대통] ${R.grade}등급 · ${R.title}\n${R.summary.join(' ')}\n상위 ${top}%`;
    try { await navigator.clipboard.writeText(txt); $('copied').textContent = '복사했다'; } catch (e) { $('copied').textContent = '복사가 막혔다. 위 글을 직접 선택해 복사하세요.'; }
  };
}
function chart() {
  const pts = [S.v0.sup, ...S.hist.map(h => h.sup)];
  const W = 600, H = 200, px = i => 30 + i * (W - 50) / 20, py = v => H - 24 - v * (H - 44) / 100;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join('');
  const grid = [0, 25, 50, 75, 100].map(v => `<line x1="30" x2="${W - 20}" y1="${py(v)}" y2="${py(v)}" class="gl"/><text x="24" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const yrs = [1, 2, 3, 4, 5].map(y => `<text x="${px(y * 4 - 2)}" y="${H - 6}" text-anchor="middle">${y}년 차</text>`).join('');
  const mid = S.hist.length >= 8 ? `<line x1="${px(8)}" x2="${px(8)}" y1="10" y2="${H - 24}" class="ml"/><text x="${px(8) + 4}" y="18" class="ml-t">중간선거</text>` : '';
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
<nav class="hnav">${[['h-how', '게임 방법'], ['h-stat', '지표'], ['h-pol', '정치 상식'], ['h-eco', '경제 상식'], ['h-sec', '외교·안보']].map(([i, n]) => `<a href="#${i}" data-jump="${i}">${n}</a>`).join('')}</nav>
<div class="hbody">
<section id="h-how"><h3>게임 방법</h3>
<ol class="steps">
<li><b>시간이 흐른다.</b> 1주씩 저절로 흐른다. 위쪽 버튼으로 멈추거나 1~8배로 빠르게 할 수 있다. "다음 결정까지"를 누르면 다음 결정 전까지 빨리 감는다.</li>
<li><b>결정의 순간이 온다.</b> 석 달에 한두 번 긴급 보고가 뜬다. 하나를 고르기 전까지 시간이 멈춘다. 선택지마다 오를 지표는 파란 표, 내릴 지표는 빨간 표로 붙는다. 오르면 막대가 오르막, 내리면 내리막이고, 막대가 많이 찰수록 폭이 크다. 노란 '운' 표는 운에 따라 오르거나 내린다는 뜻이고, 연한 표는 그대로일 수도 있다는 뜻이다. 오른쪽 위 "보류"를 누르면 창을 잠시 치우고 화면을 살펴볼 수 있다. 시간은 여전히 멈춰 있고, 위쪽 "다시 보기"로 돌아온다. "자동 결정"을 켜면 알아서 고른다.</li>
<li><b>정책은 언제든 낼 수 있다.</b> 오른쪽 상시 정책 중 법안은 국회에 내면 2~4주 뒤 표결한다. 국회 관계가 좋을수록 통과될 확률이 높다. 회담, 기자회견, 순방, 장관 교체는 바로 시행된다. 한 번 쓴 정책은 몇 주 기다려야 다시 쓸 수 있다.</li>
<li><b>국정 기조를 정한다.</b> 고른 분야가 석 달마다 조금씩 오른다. 대신 나라 살림이 조금 든다.</li>
<li><b>사소한 일도 일어난다.</b> 옛 미담이 발굴되거나 말실수가 퍼지는 일은 고를 수 없다. 운도 실력이다.</li>
<li><b>지표는 서로 얽혀 있다.</b> 경기가 좋으면 세금이 더 걷히고, 시간이 지나면 서민 살림도 나아진다. 나라 곳간이 비면 빚 이자가 경제를 짓누르고 복지와 국방 예산이 깎인다. 지지율은 이런 성적표를 따라가서, 성적이 나쁜데 반짝 오른 지지율은 오래 버티지 못한다. 석 달마다 국정 기록에 그 흐름이 정리된다.</li>
<li><b>흐름은 굴러간다.</b> 지표가 좋을수록 좋은 소식과 기회가, 나쁠수록 그 분야의 위기와 악재가 더 자주 찾아온다. 무너지기 시작한 분야는 일찍 손봐야 한다.</li>
<li><b>5년이 지나면 평가를 받는다.</b> S부터 F까지 등급, 별칭, 임기 요약문이 나온다. 지지율이 바닥을 치거나 탄핵되면 일찍 끝난다.</li>
</ol></section>
<section id="h-stat"><h3>지표</h3><dl>
${T('지지율', '국민 중 대통령이 일을 잘한다고 보는 사람의 비율이다.', '경제(30%), 민생(27%), 나라 살림(15%), 안보(12%), 언론 관계, 국회 관계를 합친 성적표를 향해 움직인다. 취임 첫해에는 기대감이 얹히고, 4년 차부터는 피로감이 쌓인다. 나라 살림·경제·민생 중 하나라도 무너지면 지지율에 천장이 생긴다. 석 달 동안 두 번 연속 5% 아래로 떨어지면 물러나야 한다.')}
${T('경제', '일자리, 성장, 주가처럼 나라 경기가 얼마나 좋은지를 합친 점수다.', '나라 살림이 바닥나거나 안보가 불안하거나 국회가 마비되면 저절로 깎인다.')}
${T('민생·복지', '서민들의 살림살이와 나라가 어려운 사람을 얼마나 돕는지를 뜻한다.', '시간을 두고 경제를 따라간다. 나라 곳간이 비면 복지가 줄어든다.')}
${T('안보·외교', '나라를 지키는 힘과 다른 나라와의 관계다.')}
${T('국회 관계', '국회, 특히 야당과 얼마나 대화가 되는지를 뜻한다.', '법안 통과 확률이 주로 이 지표로 정해지고, 지지율도 조금 보탠다. 지지율이 낮으면 여당부터 등을 돌려 조금씩 떨어진다.')}
${T('나라 살림', '정부가 쓸 수 있는 돈의 여유다. 세금을 더 걷으면 오르고, 돈을 풀면 내려간다.', '경제가 좋으면 저절로 채워지고, 나쁘면 줄어든다. 30 아래로 내려가면 빚 이자가 경제를 끌어내리고, 15 아래면 신용등급이 강등된다.')}
${T('숨은 지표 3개', '언론 관계, 측근 리스크(측근이 사고를 칠 위험), 역사적 유산(먼 훗날의 평가)은 보이지 않다가 퇴임 때 공개된다.')}
</dl></section>
<section id="h-pol"><h3>정치 상식</h3><dl>
${T('여당', '대통령이 속한 정당이다. 정부와 같은 편이라 대체로 정부 정책에 찬성한다.')}
${T('야당', '대통령이 속하지 않은 정당이다. 정부를 감시하고 비판하는 역할을 한다. 가장 큰 야당을 제1야당이라 부른다.')}
${T('여소야대 · 여대야소', '국회 의석이 야당이 더 많으면 여소야대, 여당이 더 많으면 여대야소다. 여소야대면 법을 통과시키기 어렵다.')}
${T('국회', '국민이 뽑은 국회의원이 모여 법을 만들고 나라 예산을 정하는 곳이다.')}
${T('법안 · 표결', '법안은 새로 만들거나 고치려는 법의 초안이다. 국회의원들이 찬반 투표(표결)를 한다.')}
${T('가결 · 부결', '표결에서 찬성이 많아 통과되면 가결, 반대가 많아 무산되면 부결이다.')}
${T('거부권', '국회가 통과시킨 법을 대통령이 받아들이지 않고 다시 국회로 돌려보내는 권한이다.')}
${T('특검', '특별검사의 줄임말이다. 권력자와 얽힌 사건을 정부와 독립된 검사가 따로 수사하게 하는 제도다.')}
${T('탄핵', '대통령 같은 고위 공직자가 법을 크게 어겼을 때 국회가 물러나게 하는 절차다. 국회에서 가결되면 대통령은 바로 일을 멈춘다.')}
${T('총선 · 중간선거', '국회의원을 뽑는 선거를 총선이라 한다. 대통령 임기 중간에 치러져 정부에 대한 중간 평가가 된다.', '2년 차에 치르며, 결과에 따라 국회 관계가 크게 바뀐다.')}
${T('공약', '선거 때 당선되면 하겠다고 국민에게 한 약속이다.')}
${T('국무총리 · 장관', '국무총리는 대통령을 도와 정부 부처들을 이끈다. 장관은 각 부처(경제, 국방, 교육 등)의 책임자다.')}
${T('비서실장', '대통령 곁에서 일정과 보좌진을 챙기는 최측근이다.')}
${T('레임덕', '임기 말 대통령의 힘이 빠져 말이 잘 먹히지 않는 상태다.', '임기 4년 차부터 국회 관계가 조금씩 떨어진다.')}
${T('보수 · 진보', '보수는 시장과 전통, 안보를 중시하는 편이고, 진보는 분배와 복지, 변화를 중시하는 편이다. 어느 쪽이 옳다는 뜻은 아니다.', '내 정당 성향과 맞는 선택을 하면 지지층이 좋아한다.')}
</dl></section>
<section id="h-eco"><h3>경제 상식</h3><dl>
${T('경제 성장률', '나라 전체가 1년 동안 번 돈이 작년보다 몇 % 늘었는지를 뜻한다. 높을수록 경기가 좋다는 신호다.')}
${T('물가 상승률', '물건값이 1년 전보다 몇 % 올랐는지다. 너무 높으면 월급은 그대로인데 생활비만 오른다.')}
${T('최저임금', '일한 사람에게 1시간에 최소한 이만큼은 줘야 한다고 법으로 정한 금액이다.')}
${T('법인세', '회사가 번 돈에 매기는 세금이다. 올리면 나라 수입이 늘고, 내리면 기업 투자가 늘 수 있다.')}
${T('예산 · 추가 예산', '예산은 정부가 1년 동안 쓸 돈의 계획이다. 해마다 국회가 정한다. 갑자기 돈이 더 필요하면 추가 예산(추경)을 짠다.')}
${T('국가 부채', '나라가 진 빚이다. 돈을 많이 풀수록 늘어난다.')}
${T('규제', '기업이나 개인이 하면 안 되는 일을 정해 둔 규칙이다. 풀면 사업하기 쉬워지지만 안전이나 공정이 흔들릴 수 있다.')}
${T('국민연금', '일할 때 조금씩 돈을 내고, 나이 들어 매달 돌려받는 제도다. 받는 사람이 늘고 내는 사람이 줄면 기금이 바닥난다.')}
${T('합계출산율', '여성 한 명이 평생 낳을 것으로 보는 아이 수다. 2.1명은 돼야 인구가 유지된다.')}
${T('환율', '우리 돈과 다른 나라 돈을 바꾸는 비율이다. 환율이 오르면 수입품이 비싸진다.')}
${T('전세 · 전세사기', '집주인에게 큰돈을 맡기고 월세 없이 사는 방식이 전세다. 집주인이 그 돈을 돌려주지 않고 사라지는 것이 전세사기다.')}
</dl></section>
<section id="h-sec"><h3>외교·안보</h3><dl>
${T('동맹', '전쟁 같은 위기 때 서로 돕기로 약속한 나라 사이의 관계다.')}
${T('방위비 분담금', '우리 땅에 머무는 동맹국 군대의 비용 중 우리가 내는 몫이다.')}
${T('연합훈련', '동맹국 군대와 함께 하는 군사 훈련이다. 상대편 나라는 이를 위협으로 보고 반발하기도 한다.')}
${T('정상회담', '나라의 최고 지도자끼리 만나 이야기하는 회담이다.')}
${T('수출 규제', '다른 나라에 특정 물건을 팔지 못하게 막는 조치다. 외교 갈등 때 압박 수단으로 쓰인다.')}
${T('업무개시명령', '파업으로 나라 경제가 크게 흔들릴 때 정부가 일터로 돌아가라고 내리는 명령이다.')}
</dl></section>
<p class="sm mu">게임 속 나라, 정당, 인물은 모두 가상이다. 정치 상식 설명은 이해를 돕기 위해 쉽게 줄여 쓴 것이다.</p>
</div>`;
let helpWasRunning = false;
function openHelp() {
  const h = $('help');
  if (!h.innerHTML) h.innerHTML = `<div class="hpanel" role="dialog" aria-modal="true" aria-labelledby="help-t">${HELP}</div>`;
  helpWasRunning = running && view === 'game';
  if (helpWasRunning) { stop(); update(); }
  h.hidden = false;
  $('help-x').focus();
}
function closeHelp() {
  $('help').hidden = true;
  if (helpWasRunning && S && S.phase === 'run') { play(); update(); }
  $('helpbtn').focus();
}
$('helpbtn').onclick = openHelp;
$('help').addEventListener('click', e => {
  if (e.target.id === 'help' || e.target.id === 'help-x') return closeHelp();
  const j = e.target.closest('[data-jump]');
  if (j) { e.preventDefault(); const hb = $('help').querySelector('.hbody'), t = document.getElementById(j.dataset.jump); if (hb && t) hb.scrollTop = t.offsetTop - 4; }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('help').hidden) closeHelp(); });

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
    <optgroup label="사소한 사건">${MINOR.map(([t], i) => `<option value="minor:${i}">${esc(t)}</option>`).join('')}</optgroup>
  </select>
  <div class="db"><button id="dev-minor-go">골라서 발생</button></div>
  <h4>정기 이벤트 (결정)</h4>
  <select id="dev-ev">${EVENTS.map(e => `<option value="${e.id}">${esc(e.t)}${e.q ? '' : e.w ? '' : ' · 후속'}</option>`).join('')}</select>
  <div class="db"><button id="dev-ev-go">지금 발생</button></div>
  <p class="note">결정 창이 떠 있는 동안에는 새 결정 이벤트를 띄울 수 없다.</p>`;
}
function devAfter() { const a = $('dev-minor').value, b = $('dev-ev').value; save(); update(); renderDev(); $('dev-minor').value = a; $('dev-ev').value = b; }
$('devbtn').onclick = () => { const d = $('dev'); if (d.hidden) { renderDev(); d.hidden = false; } else d.hidden = true; };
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
  if (d && d.S) { S = d.S; view = d.view || 'game'; spd = d.spd || 1; held = !!d.held; }
  render();
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
