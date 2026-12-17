{
const $ = id => document.getElementById(id);
const app = $('app');
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMES = Object.fromEntries([...STATS, ...HIDDEN]);
const LEADERS = [['대서양연방 대통령', '하워드 클라인'], ['대륙국 주석', '룽전위'], ['열도국 총리', '사카모토 레이'], ['북율 국무위원장', '리창혁']];
let S = null, view = 'start', spd = 1, running = false, ff = false, auto = false, acc = 0, autoT = null, autoKey = null;

const store = {
  get() { try { return JSON.parse(localStorage.getItem('hanyul-presidents') || '[]'); } catch (e) { return []; } },
  add(x) { try { const a = store.get(); a.unshift(x); localStorage.setItem('hanyul-presidents', JSON.stringify(a.slice(0, 30))); } catch (e) {} }
};
function save() { window.claude?.hot?.snapshot?.(() => ({ S, view, spd })); }

const START = new Date(2027, 4, 10);
function dateOf(w) { const d = new Date(START); d.setDate(d.getDate() + w * 7); return d; }
function ym(w) { const d = dateOf(w); return `${d.getFullYear()}년 ${d.getMonth() + 1}월`; }
function monthOfTerm(w) { return Math.min(60, Math.floor(w * 7 / 30.44) + 1); }
function setHTML(id, h) { const e = $(id); if (e && e.__h !== h) { e.innerHTML = h; e.__h = h; } }
function chips(d) {
  return Object.entries(d || {}).filter(([k, n]) => n && VIS.includes(k)).map(([k, n]) => `<span class="chip ${n > 0 ? 'up' : 'dn'}">${NAMES[k]} ${n > 0 ? '+' : ''}${n}</span>`).join('');
}
function sceneBox(sc, cap) {
  return `<figure class="scene" data-scene="${esc(sc.k)}">${sc.img ? `<img src="${esc(sc.img)}" alt="${esc(sc.t)}">` : `<div class="ph"><span class="mu sm">이미지 자리</span><b>${esc(sc.t)}</b></div>`}<figcaption>${esc(cap)}</figcaption></figure>`;
}

// ---------- 시작 ----------
function renderStart() {
  stop();
  const past = store.get();
  app.className = 'wrap';
  app.innerHTML = `
  <section class="hero">
    <div>
      <p class="kicker">한율공화국 대통령 시뮬레이션</p>
      <h1>5천만분의 1</h1>
      <p class="lede">오늘 당신은 한율공화국의 대통령이 된다. 취임 당시의 경제도, 국회 의석도 고를 수 없다. 시간은 멈추지 않고 흐르고, 결정의 순간은 예고 없이 찾아온다.</p>
      <button class="primary" id="go">취임하기</button>
      <p class="fine">한 판 10~15분 · 국명·인물·정당은 모두 가상입니다</p>
    </div>
    ${sceneBox({ k: 'title', t: '취임식 날 아침, 대통령실 앞 광장' }, '서경 · 대통령실')}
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
  const leanW = S.lean === 'c' ? '보수' : '진보';
  app.className = 'wrap';
  app.innerHTML = `
  <section class="inaug">
    <p class="kicker">제${20 + S.no}대 대통령 취임 준비</p>
    <h1>${esc(sc.t)}, 당신이 취임한다</h1>
    <div class="cards">
      <div class="card"><span class="mu">국정 상황</span><b>${esc(sc.t)}</b><p>${esc(sc.d)}</p></div>
      <div class="card"><span class="mu">출발 지지율</span><b class="big">${S.v.sup}%</b><p>당선 직후의 기대감이다.</p></div>
      <div class="card"><span class="mu">국회</span><b>${S.minority ? '여소야대' : '여대야소'}</b><p>제1야당은 ${esc(S.opp)}이다.</p></div>
    </div>
    <div class="form">
      <div><label for="pname">대통령 이름</label><input id="pname" maxlength="8" placeholder="한지윤" autocomplete="off"></div>
      <div><label for="pparty">소속 정당 이름 (${leanW} 성향)</label><input id="pparty" maxlength="10" placeholder="${S.lean === 'c' ? '미래한율당' : '새날민주당'}" autocomplete="off"></div>
    </div>
    <h2>취임사의 기조를 고르면 임기가 시작된다</h2>
    <div class="tones">${TONES.map((t, i) => `<button class="choice" data-t="${i}"><b>${t.l}</b><span>${t.d}</span></button>`).join('')}</div>
  </section>`;
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const nm = ($('pname').value.trim() || '한지윤').slice(0, 8);
    const pt = ($('pparty').value.trim() || $('pparty').placeholder).slice(0, 10);
    begin(S, nm, pt, +b.dataset.t);
    view = 'game'; save(); render(); play(); update();
  });
}

// ---------- 게임 화면 ----------
function renderGame() {
  app.className = 'game';
  app.innerHTML = `
  <div class="topbar"><div class="tb">
    <span class="logo">5천만분의 <em>1</em></span>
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
  <div class="cols">
    <aside class="col">
      <section class="pcard">
        <div class="pstrip"><span>대통령 신원 기록 · 제${20 + S.no}대</span><span>${START.getFullYear()}</span></div>
        <div class="pbody">
          <div class="ptop"><div class="avatar" aria-hidden="true">${esc(S.name.slice(0, 1))}</div><h2>${esc(S.name)}</h2></div>
          <dl>
            <dt>소속</dt><dd>${esc(S.party)}</dd>
            <dt>성향</dt><dd>${S.lean === 'c' ? '보수' : '진보'}</dd>
            <dt>나이</dt><dd>${S.prof.age}세</dd>
            <dt>출신</dt><dd>${esc(S.prof.home)}</dd>
            <dt>전 직업</dt><dd>${esc(S.prof.job)}</dd>
            <dt>학력</dt><dd>${esc(S.prof.edu)}</dd>
            <dt>기질</dt><dd>${esc(S.prof.trait)}</dd>
            <dt>취임 상황</dt><dd>${esc(SCENARIOS[S.sc].t)}</dd>
          </dl>
        </div>
      </section>
      <section class="box"><div class="bh"><h3>국정 지표</h3><span class="mu sm">0~100</span></div><div id="g-bars"></div>
        <details><summary>지표는 무엇을 뜻하나요?</summary><p class="sm mu">지지율이 두 분기 연속 5% 아래면 임기가 끝난다. 재정이 30 아래면 경제가 매 분기 깎인다. 국회 협치가 높을수록 법안이 잘 통과된다. 언론 관계, 측근 리스크, 역사적 유산은 숨어 있다가 퇴임 때 공개된다.</p></details>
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

const FOCUS_D = { eco: '매 분기 경제 +2, 재정 -1', wel: '매 분기 민생·복지 +2, 재정 -1', sec: '매 분기 안보·외교 +2, 재정 -1', asm: '매 분기 국회 협치 +2' };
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
  setHTML('g-bars', STATS.map(([k, n]) => `<div class="bar ${S.v[k] < 25 ? 'warn' : ''}"><span>${n}</span><span class="bt"><b style="width:${S.v[k]}%"></b></span><span class="bv">${S.v[k]}</span></div>`).join(''));
  setHTML('g-scene', sceneBox(scene(S), `서경 · 대통령실 · ${ym(w)}`));
  setHTML('g-focus', PRIORITIES.map(([k, n]) => `<button data-f="${k}" class="${S.focus === k ? 'on' : ''}">${n}</button>`).join(''));
  $('g-focus-d').textContent = FOCUS_D[S.focus] || '';
  const pc = Math.round(passChance(S) * 100);
  $('g-pass').textContent = `지금 법안 가결 확률 ${pc}%`;
  setHTML('g-pol', POLICIES.map(p => {
    const pend = S.bills.some(b => b.id === p.id);
    const left = (S.cd[p.id] || 0) - w;
    const dis = pend || left > 0 || S.phase !== 'run';
    const st = pend ? '국회 표결 대기' : left > 0 ? `${left}주 뒤 다시 가능` : p.bill ? `국회 표결 필요 · ${pc}%` : '즉시 시행';
    return `<button class="pb" data-pol="${p.id}" ${dis ? 'disabled' : ''}><b>${p.l}</b><span>${p.d}</span><em class="${pend ? 'pend' : ''}">${st}</em></button>`;
  }).join(''));
  setHTML('g-feed', S.feed.slice(0, 60).map(f => `<li class="k-${f.kind}"><span class="fw">${ym(f.w).replace('년 ', '.').replace('월', '')}</span><div><p>${esc(f.t)}</p>${f.sub ? `<small>${esc(f.sub)}</small>` : ''}${chips(f.d) ? `<div class="cs">${chips(f.d)}</div>` : ''}</div></li>`).join(''));
  setHTML('g-ppl', [
    ['국무총리', S.staff.pm, rel(S.v.wel, ['든든한 버팀목', '무난함', '사퇴설 솔솔', '경질 압박'])],
    ['비서실장', S.staff.chief, S.h.cro >= 60 ? '구설이 끊이지 않음' : S.h.cro >= 40 ? '실세로 불림' : '충직함'],
    [`여당 대표 · ${S.party}`, S.staff.rulingLead, rel(S.v.sup, ['대통령과 한 몸', '협조적', '거리두기 시작', '공개 비판'])],
    [`야당 대표 · ${S.opp}`, S.staff.oppLead, rel(S.v.asm, ['대화 상대', '견제', '냉랭함', '전면 투쟁'])]
  ].map(([r, n, t]) => `<li><b>${esc(n)}</b><span class="mu sm">${esc(r)}</span><span class="sm">${esc(t)}</span></li>`).join(''));
  setHTML('g-lead', LEADERS.map(([r, n], i) => `<li><b>${n}</b><span class="mu sm">${r}</span><span class="sm">${i === 3 ? rel(S.v.sec, ['대화 신호', '탐색전', '도발 위협', '군사 긴장']) : rel(S.v.sec + (i === 1 ? -8 : 4), ['우호적', '실리 외교', '불편한 관계', '갈등 고조'])}</span></li>`).join(''));
  const cal = [];
  if (w < 104) cal.push(['중간선거', `${104 - w}주 남음`]);
  S.bills.forEach(b => cal.push([PO[b.id].hd + ' 표결', `${Math.max(0, b.at - w)}주 뒤 · 가결 확률 ${Math.round(b.p * 100)}%`]));
  cal.push(['임기 종료', `${260 - w}주 남음`]);
  setHTML('g-cal', cal.map(([a, b]) => `<li><b>${esc(a)}</b><span class="sm mu">${esc(b)}</span></li>`).join(''));
  renderModal();
}

function renderModal() {
  const m = $('modal');
  if (S.phase !== 'event') { m.hidden = true; m.__id = null; return; }
  const key = S.cur + '@' + S.week + (auto ? 'a' : '');
  if (m.__id === key) return;
  m.__id = key;
  const e = EV[S.cur];
  m.innerHTML = `<article class="ev" role="dialog" aria-modal="true" aria-labelledby="ev-t">
    <div class="bhead"><span class="tag">${esc(e.tag || '보고')}</span><span class="mu sm">대통령 긴급 보고 · ${ym(S.week)}</span></div>
    <h2 id="ev-t">${esc(e.t)}</h2><p class="body">${esc(e.b)}</p>
    <div class="choices">${e.ch.map((c, i) => `<button class="choice" data-c="${i}">${esc(c.l)}</button>`).join('')}</div>
    ${auto ? '<p class="sm mu">자동 결정이 켜져 있다. 잠시 뒤 무작위로 고른다.</p>' : ''}
  </article>`;
  m.hidden = false;
  m.querySelector('button')?.focus({ preventScroll: true });
}

function decide(i) {
  if (!S || S.phase !== 'event') return;
  clearTimeout(autoT); autoKey = null;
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
    if (auto && autoKey !== k) { autoKey = k; clearTimeout(autoT); autoT = setTimeout(() => { if (S && S.phase === 'event') decide(Math.floor(Math.random() * EV[S.cur].ch.length)); }, 1600); }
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
    const txt = `[5천만분의 1] ${R.grade}등급 · ${R.title}\n${R.summary.join(' ')}\n상위 ${top}%`;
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
app.addEventListener('click', e => {
  if (view !== 'game' || !S) return;
  const f = e.target.closest('[data-f]'); if (f) { S.focus = f.dataset.f; save(); update(); return; }
  const p = e.target.closest('[data-pol]'); if (p && !p.disabled) { propose(S, p.dataset.pol); save(); update(); return; }
  const c = e.target.closest('[data-c]'); if (c) decide(+c.dataset.c);
});
function boot(d) {
  if (d && d.S) { S = d.S; view = d.view || 'game'; spd = d.spd || 1; }
  render();
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
}
