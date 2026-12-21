// ===== 장면 일러스트 (손그림 스타일 SVG) =====
const ART = (() => {
  const K = '#211a14';
  const C = {
    sky: '#f2d7a0', sky2: '#eab27a', dusk: '#d98a5f', cream: '#f6e6c4', wall: '#e9cf9c', wall2: '#d9b57a',
    ochre: '#e0aa4f', peach: '#f1b08e', terra: '#c4623b', red: '#c9473a', sage: '#8fa463', green: '#5d7a3e',
    brown: '#8a5a3a', dbrown: '#5e3d28', blue: '#6c8fa0', navy: '#3f5a6e', gray: '#a99b86', dgray: '#6e6355',
    skin: '#f3c79b', skin2: '#d9a274', hair: '#3a2e26', white: '#fbf3e2', olive: '#7d7a45'
  };
  const sw = 7;
  // 겹쳐 칠한 수채 번짐 + 굵은 외곽선
  const wc = (d, fill, o = {}) => `<path d="${d}" fill="${fill}" opacity=".38" transform="translate(${o.dx ?? 4} ${o.dy ?? 5})"/><path d="${d}" fill="${fill}" stroke="${o.noline ? 'none' : K}" stroke-width="${o.w ?? sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const R = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`;
  const E = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  const line = (d, w = sw, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cloud = (x, y, s, c = C.cream) => wc(`M${x} ${y}q${-28 * s} 0 ${-24 * s} ${-22 * s}q${4 * s} ${-26 * s} ${34 * s} ${-20 * s}q${14 * s} ${-26 * s} ${46 * s} ${-12 * s}q${30 * s} ${-6 * s} ${32 * s} ${22 * s}q${22 * s} ${8 * s} ${8 * s} ${32 * s}Z`, c, { w: 4 });
  const tree = (x, y, s = 1, c = C.sage) => wc(R(x - 5 * s, y - 40 * s, 10 * s, 40 * s), C.brown, { w: 4 }) + wc(`M${x} ${y - 108 * s}q${38 * s} ${4 * s} ${36 * s} ${42 * s}q${4 * s} ${30 * s} ${-36 * s} ${30 * s}q${-40 * s} 0 ${-36 * s} ${-30 * s}q${-2 * s} ${-38 * s} ${36 * s} ${-42 * s}Z`, c, { w: 4 });
  // 사람: 둥근 머리, 단순한 몸, 팔 자세(0 내림, 1 한 팔 흔들기, 2 양팔 들기)
  const person = (x, y, s, body, arm = 0, o = {}) => {
    const h = 26 * s;
    let a = '';
    if (arm === 1) a = line(`M${x + 14 * s} ${y - 40 * s}l${14 * s} ${-26 * s}`, 4.5 * s);
    if (arm === 2) a = line(`M${x - 14 * s} ${y - 40 * s}l${-12 * s} ${-28 * s}M${x + 14 * s} ${y - 40 * s}l${12 * s} ${-28 * s}`, 4.5 * s);
    const sign = o.sign ? wc(R(x - 14 * s, y - 118 * s, 76 * s, 34 * s), o.sign, { w: 4 }) + line(`M${x + 24 * s} ${y - 84 * s}v${44 * s}`, 4) + (o.text ? `<text x="${x + 24 * s}" y="${y - 95 * s}" font-size="${14 * s}" font-weight="900" text-anchor="middle" fill="${K}" font-family="'Noto Sans KR',sans-serif">${o.text}</text>` : '') : '';
    return sign + a + wc(`M${x - 17 * s} ${y}q${-2 * s} ${-44 * s} ${17 * s} ${-48 * s}q${19 * s} ${4 * s} ${17 * s} ${48 * s}Z`, body, { w: 4.5 }) +
      wc(E(x, y - 62 * s, 13 * s, 14 * s), C.skin, { w: 4.5 }) +
      (o.hair !== false ? `<path d="M${x - 13 * s} ${y - 64 * s}q${2 * s} ${-18 * s} ${13 * s} ${-14 * s}q${11 * s} ${-4 * s} ${13 * s} ${14 * s}q${-6 * s} ${-8 * s} ${-13 * s} ${-6 * s}q${-7 * s} ${-2 * s} ${-13 * s} ${6 * s}Z" fill="${o.hc || C.hair}" stroke="${K}" stroke-width="3"/>` : '') +
      (o.face !== false ? line(`M${x - 5 * s} ${y - 60 * s}h${2 * s}M${x + 4 * s} ${y - 60 * s}h${2 * s}`, 3) : '');
  };
  const leaf = (x, y, r, c) => `<path d="M${x} ${y}q7 -9 14 0q-7 9 -14 0Z" transform="rotate(${r} ${x} ${y})" fill="${c}" stroke="${K}" stroke-width="2.5"/>`;
  const defs = id => `<defs><filter id="${id}w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
  <filter id="${id}p"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .2  0 0 0 .11 0"/></filter>
  <radialGradient id="${id}g" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fff3d2" stop-opacity=".25"/><stop offset="1" stop-color="#9a5a2a" stop-opacity=".2"/></radialGradient></defs>`;
  const wrap = (id, label, body) => `<svg viewBox="0 0 800 400" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid slice">${defs(id)}<g filter="url(#${id}w)">${body}</g><rect width="800" height="400" fill="url(#${id}g)"/><rect width="800" height="400" filter="url(#${id}p)"/></svg>`;
  const ground = (y, c) => wc(`M-10 ${y}q200 -10 410 0t420 0V410H-10Z`, c);
  const sky = (c1, c2) => `<rect width="800" height="400" fill="${c1}"/><path d="M0 0H800V150Q400 120 0 160Z" fill="${c2}" opacity=".55"/>`;

  // 대통령실 건물 (푸른 지붕 대신 따뜻한 기와색)
  const office = (cx, by, s = 1) => {
    const w = 300 * s;
    return wc(R(cx - w / 2, by - 92 * s, w, 92 * s), C.cream) +
      [0, 1, 2, 3, 4, 5].map(i => wc(R(cx - w / 2 + 24 * s + i * 44 * s, by - 72 * s, 24 * s, 50 * s), C.blue, { w: 4 })).join('') +
      wc(`M${cx - w / 2 - 34 * s} ${by - 88 * s}q${w / 2 + 34 * s} ${-26 * s} ${w + 68 * s} 0l${-30 * s} ${-36 * s}q${-(w / 2 + 4 * s)} ${-16 * s} ${-(w + 8 * s)} 0Z`, C.terra) +
      wc(`M${cx - w / 2 + 2 * s} ${by - 124 * s}q${w / 2 - 2 * s} ${-14 * s} ${w - 4 * s} 0l${-34 * s} ${-30 * s}h${-(w - 72 * s)}Z`, C.red) +
      wc(R(cx - 34 * s, by - 50 * s, 68 * s, 50 * s), C.brown, { w: 4 }) +
      line(`M${cx - w / 2 - 20 * s} ${by + 6 * s}H${cx + w / 2 + 20 * s}`, 5);
  };
  const flag = (x, by, h) => line(`M${x} ${by}V${by - h}`, 5) + wc(`M${x} ${by - h}h56q-6 16 0 34h-56Z`, C.white, { w: 4.5 }) + `<path d="M${x + 2} ${by - h + 2}h16v30h-16Z" fill="${C.terra}"/>` + `<circle cx="${x + 36}" cy="${by - h + 17}" r="8" fill="${C.ochre}" stroke="${K}" stroke-width="2.5"/>`;

  const S = {};
  S.title = () => wrap('t', '눈을 뜬 아침, 햇살이 드는 국회의사당',
    sky(C.sky, C.dusk) + wc(E(640, 90, 42, 42), '#f6c867') + cloud(200, 120, 1.1, '#e8d6b8') + cloud(330, 80, .8, '#dcc6a5') +
    ground(300, C.olive) +
    wc(R(230, 190, 340, 110), C.cream) +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => wc(R(248 + i * 40, 206, 14, 94), C.wall, { w: 3.5 })).join('') +
    wc(R(214, 176, 372, 18), C.wall2) +
    wc(`M300 176q100 -112 200 0Z`, '#b9a37c') + line('M330 150q70 -40 140 0', 3.5) +
    person(120, 360, 1, C.navy, 0) + person(170, 366, .95, C.terra, 0) + person(660, 362, 1, C.sage, 1) +
    wc(R(0, 366, 800, 40), C.wall2, { w: 0, noline: true }));

  S['crisis-room'] = () => wrap('c', '긴급회의가 열린 대통령실 상황실',
    `<rect width="800" height="400" fill="#c9a774"/>` + wc(R(-10, 0, 820, 250), '#d8b985', { noline: true }) +
    wc(R(90, 40, 200, 120), C.navy) + wc(R(310, 30, 180, 130), '#2f3f4a') + wc(R(510, 40, 200, 120), C.navy) +
    line('M110 120l30 -20l25 14l30 -40l30 30l40 -30', 4, C.red) + wc(E(400, 92, 34, 34), C.red, { w: 4 }) + `<text x="400" y="103" font-size="30" font-weight="900" text-anchor="middle" fill="${C.white}" font-family="sans-serif">!</text>` +
    wc(E(570, 95, 20, 20), C.ochre, { w: 3.5 }) + line('M610 80h70M610 100h56M610 120h64', 4, C.cream) +
    wc(`M320 180h160l-20 -20h-120Z`, C.ochre, { w: 4 }) + line('M400 160V30', 4) +
    person(170, 300, 1.15, C.navy, 0) + person(260, 300, 1.15, C.terra, 0) + person(540, 300, 1.15, C.sage, 0) + person(630, 300, 1.15, C.dgray, 1) +
    wc(`M60 300h680l40 70H20Z`, C.brown) + line('M120 300l-20 70M680 300l20 70', 4) +
    wc(R(220, 318, 70, 40), C.white, { w: 3.5 }) + wc(R(470, 314, 80, 46), C.white, { w: 3.5 }) + line('M480 328h50M480 342h40', 3) +
    wc(E(380, 330, 14, 10), C.cream, { w: 3.5 }));

  S['budget-ruin'] = () => wrap('b', '정당 앞 쓰레기와 낙엽이 뒹굴거리는 이미지',
    sky('#e6c38f', '#c98d5c') + cloud(640, 90, .9, '#d9c4a2') +
    wc(R(150, 60, 500, 250), C.wall) +
    [0, 1, 2, 3].map(r => [0, 1, 2, 3, 4, 5].map(i => wc(R(180 + i * 76, 90 + r * 50, 44, 30), r === 1 && i === 2 ? C.dgray : '#9fb0b0', { w: 3.5 })).join('')).join('') +
    wc(R(280, 22, 240, 46), C.cream) + `<text x="400" y="56" font-size="26" font-weight="900" text-anchor="middle" fill="${K}" font-family="'Noto Sans KR',sans-serif">당 사</text>` +
    ground(310, '#b99a6c') +
    wc(`M200 320q-10 -40 20 -48q34 -6 40 28q10 30 -20 34q-30 6 -40 -14Z`, '#4a4743') + line('M215 274l10 -14l10 14', 4) +
    wc(`M250 334q-8 -32 18 -38q30 -4 32 26q4 22 -20 24q-24 4 -30 -12Z`, '#5a5650') +
    wc(R(560, 300, 30, 42), C.red, { w: 4 }) + wc(`M612 340l34 -6l4 10l-34 8Z`, C.gray, { w: 3.5 }) +
    wc(`M420 360q30 -10 60 0l-6 14q-24 -6 -48 0Z`, C.white, { w: 3.5 }) +
    line('M90 300q60 -30 120 -10M560 250q70 -30 140 0', 3, C.dbrown) +
    [[120, 330, 20, C.ochre], [160, 352, -40, C.terra], [330, 340, 60, C.ochre], [380, 372, 10, C.red], [500, 345, -20, C.terra], [520, 376, 70, C.ochre], [680, 350, 30, C.terra], [720, 372, -60, C.ochre], [300, 290, 40, C.terra], [610, 270, -30, C.ochre], [700, 250, 10, C.terra]].map(a => leaf(...a)).join('') +
    tree(90, 320, 1, '#a8853f') + tree(720, 320, .9, '#b77b3a'));

  S.protest = () => wrap('p', '정당 앞 시위하는 국민들',
    sky(C.sky, C.dusk) + wc(R(170, 40, 460, 240), C.wall) +
    [0, 1, 2].map(r => [0, 1, 2, 3, 4].map(i => wc(R(200 + i * 86, 70 + r * 56, 50, 32), '#9fb0b0', { w: 3.5 })).join('')).join('') +
    wc(R(300, 8, 200, 40), C.cream) + `<text x="400" y="38" font-size="22" font-weight="900" text-anchor="middle" fill="${K}" font-family="'Noto Sans KR',sans-serif">당 사</text>` +
    ground(270, '#c8a777') +
    person(90, 330, 1.05, C.terra, 0, { sign: C.white, text: '책임져라' }) + person(200, 320, 1, C.sage, 2) + person(300, 336, 1.1, C.navy, 0, { sign: C.ochre, text: '퇴진!' }) +
    person(410, 322, 1, C.red, 2) + person(510, 334, 1.08, C.olive, 0, { sign: C.white, text: '민생부터' }) + person(620, 322, 1, C.blue, 2) + person(720, 336, 1.08, C.peach, 0, { sign: C.cream, text: '못살겠다' }) +
    person(150, 400, 1.2, C.dbrown, 0) + person(360, 404, 1.25, C.ochre, 0) + person(560, 402, 1.2, C.terra, 0) + person(760, 404, 1.2, C.sage, 0));

  S.tension = () => wrap('n', '접경 지역에 배치된 장갑차와 긴장한 병사들',
    sky('#e9c99a', '#c28a63') + wc(`M-10 230l140 -90l120 70l140 -110l170 120l120 -70l130 80V300H-10Z`, '#9a9a68') + wc(`M-10 260l200 -50l180 40l220 -60l220 60V320H-10Z`, '#7f8a55') +
    ground(300, '#8c7a4f') +
    line('M0 236H800', 4) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => line(`M${20 + i * 96} 210V262`, 5)).join('') + line('M0 220q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0', 3) +
    wc(`M330 330l20 -60h220l40 60Z`, '#6f7445') + wc(R(400, 236, 110, 36), '#7d8350', { w: 4.5 }) + line('M510 250h110', 9) + line('M510 250h110', 3, '#7d8350') +
    [0, 1, 2, 3, 4].map(i => wc(E(370 + i * 52, 340, 22, 22), '#4a4a3a', { w: 4 })).join('') +
    person(170, 360, 1.15, '#6d7346', 0, { hc: '#5a6338' }) + person(250, 368, 1.15, '#6d7346', 0, { hc: '#5a6338' }) + person(690, 364, 1.15, '#6d7346', 1, { hc: '#5a6338' }) +
    wc(E(660, 70, 30, 30), '#f2c46a'));

  S.recession = () => wrap('r', '셔터가 내려진 텅 빈 상점가',
    sky(C.sky, C.sky2) + ground(330, '#b79d76') +
    [0, 1, 2, 3].map(i => {
      const x = 30 + i * 190;
      return wc(R(x, 70, 170, 260), [C.wall, '#e2bf8c', C.peach, '#d9c39a'].at(i)) + wc(R(x + 10, 90, 150, 34), [C.terra, C.sage, C.navy, C.ochre].at(i), { w: 4 }) +
        wc(R(x + 18, 140, 134, 190), C.gray, { w: 4 }) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => line(`M${x + 20} ${160 + k * 19}h130`, 2.5)).join('');
    }).join('') +
    wc(R(70, 180, 90, 50), C.white, { w: 3.5 }) + `<text x="115" y="214" font-size="24" font-weight="900" text-anchor="middle" fill="${C.red}" font-family="'Noto Sans KR',sans-serif">임대</text>` +
    wc(R(450, 200, 80, 44), C.white, { w: 3.5 }) + `<text x="490" y="230" font-size="18" font-weight="900" text-anchor="middle" fill="${K}" font-family="'Noto Sans KR',sans-serif">폐업</text>` +
    person(640, 380, 1.1, C.dgray, 0) + leaf(300, 360, 20, C.ochre) + leaf(380, 374, -30, C.terra));

  S.gridlock = () => wrap('g', '야당 의원들이 퇴장한 텅 빈 국회 본회의장',
    `<rect width="800" height="400" fill="#c79e6a"/>` + wc(R(-10, -10, 820, 170), '#d9b884', { noline: true }) +
    wc(R(300, 30, 200, 110), C.navy) + wc(E(400, 85, 30, 30), C.ochre, { w: 4 }) +
    wc(R(340, 150, 120, 60), C.brown) + wc(R(380, 132, 40, 22), C.dbrown, { w: 4 }) +
    [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => {
      const x = 40 + i * 86 + (r % 2) * 20, y = 230 + r * 56;
      return wc(rr(x, y, 58, 34, 8), r === 0 && i === 4 ? C.terra : C.red, { w: 4 }) + wc(R(x - 4, y + 30, 66, 14), C.brown, { w: 3.5 });
    }).join('')).join('') +
    person(708, 270, .9, C.navy, 0) +
    '');

  S.cheer = () => wrap('h', '대통령실 앞에서 손을 흔드는 시민들',
    sky('#f4dcaa', '#f0b88a') + wc(E(120, 80, 40, 40), '#f6c867') + cloud(640, 110, .9) + office(400, 250, .9) + flag(640, 250, 120) +
    ground(255, C.sage) +
    person(80, 350, 1.05, C.terra, 2) + person(170, 340, 1, C.ochre, 1) + person(270, 352, 1.1, C.navy, 2) + person(380, 342, 1, C.peach, 1) +
    person(480, 354, 1.08, C.sage, 2) + person(580, 342, 1, C.red, 1) + person(690, 352, 1.08, C.blue, 2) +
    person(130, 404, 1.2, C.dbrown, 1) + person(330, 404, 1.2, C.olive, 2) + person(530, 404, 1.2, C.terra, 1) + person(730, 404, 1.2, C.ochre, 2) +
    [[90, 160, C.red], [220, 120, C.ochre], [300, 60, C.sage], [520, 70, C.red], [700, 60, C.ochre], [760, 170, C.sage], [40, 220, C.ochre]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="10" height="16" rx="2" fill="${c}" stroke="${K}" stroke-width="2" transform="rotate(${x % 50} ${x} ${y})"/>`).join(''));

  S.calm = () => wrap('m', '맑은 날의 대통령실 전경',
    sky('#f3dcaa', '#e8b682') + wc(E(660, 80, 36, 36), '#f6c867') + cloud(180, 110, 1) + cloud(470, 70, .7) +
    wc(`M-10 250l180 -90l150 70l160 -100l170 90l160 -60V300H-10Z`, '#b9b27a') +
    ground(280, C.sage) + office(400, 290, 1) + flag(630, 290, 140) +
    tree(110, 300, 1.1) + tree(190, 310, .9, C.green) + tree(700, 304, 1.05, C.green) +
    wc(`M330 296h140l60 110H270Z`, '#d9c39a', { w: 4 }) + person(250, 372, .9, C.navy, 0) + person(560, 376, .9, C.terra, 1));

  S.impeached = () => wrap('i', '헌법재판소 앞에 몰려든 취재진',
    sky('#d9b98d', '#a8765a') + cloud(150, 90, 1, '#cbb9a0') + cloud(600, 70, 1.1, '#c4b199') +
    wc(R(200, 110, 400, 170), C.cream) + wc(`M180 110h440l-220 -70Z`, C.wall2) +
    [0, 1, 2, 3, 4, 5].map(i => wc(R(230 + i * 64, 130, 22, 150), C.wall, { w: 4 })).join('') + wc(R(180, 276, 440, 20), C.wall2) +
    ground(296, '#a99070') +
    wc(R(70, 250, 40, 30), C.dgray, { w: 4 }) + line('M90 280l-20 70M90 280l20 70M90 280v70', 3.5) +
    wc(R(690, 246, 46, 32), C.dgray, { w: 4 }) + line('M712 278l-20 72M712 278l20 72', 3.5) +
    person(150, 368, 1.1, C.navy, 1) + person(240, 380, 1.1, C.dgray, 0) + person(330, 372, 1.1, C.terra, 1) + person(470, 378, 1.1, C.olive, 0) + person(560, 370, 1.1, C.navy, 1) + person(650, 382, 1.1, C.brown, 0) +
    [[168, 300], [348, 302], [578, 300]].map(([x, y]) => wc(E(x + 14, y - 2, 7, 9), K, { w: 2 }) + line(`M${x + 14} ${y + 6}l-8 22`, 4)).join(''));

  // ===== 사건별 장면 (가상 국가 기준, 실제 건물·인물·국기 없음) =====
  const tx = (x, y, s, t, c = K) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" text-anchor="middle" fill="${c}" font-family="'Noto Sans KR',sans-serif">${t}</text>`;
  const cam = (x, y) => wc(R(x, y, 40, 28), C.dgray, { w: 4 }) + wc(E(x + 20, y + 14, 9, 9), '#2f3f4a', { w: 3 });
  const apt = (x, by, w, h, c) => wc(R(x, by - h, w, h), c) + Array.from({ length: Math.floor((h - 20) / 30) }, (_, r) => [0, 1, 2].map(i => wc(R(x + 10 + i * (w - 20) / 3, by - h + 14 + r * 30, (w - 20) / 3 - 8, 14), '#9fb0b0', { w: 2.5 })).join('')).join('');
  const box = (x, y, c) => wc(R(x, y, 120, 50), c, { w: 4 }) + [1, 2, 3].map(i => line(`M${x + i * 30} ${y + 6}v38`, 2.5)).join('');
  const truck = (x, y, c) => wc(R(x, y - 54, 90, 54), c, { w: 4 }) + wc(`M${x + 90} ${y}v-40h26l18 20v20Z`, C.cream, { w: 4 }) + wc(E(x + 24, y + 4, 12, 12), '#3a3a32', { w: 3.5 }) + wc(E(x + 112, y + 4, 12, 12), '#3a3a32', { w: 3.5 });

  S.press = () => wrap('pr', '대통령실 브리핑룸의 기자회견',
    `<rect width="800" height="400" fill="#c9a774"/>` + wc(R(-10, -10, 820, 250), '#7f9aa6', { noline: true }) +
    wc(R(250, 40, 300, 140), C.navy) + tx(400, 118, 34, '국정 브리핑', C.cream) + flag(600, 230, 150) +
    person(400, 250, 1.2, C.dgray, 0) +
    wc(`M330 230h140l-14 90h-112Z`, C.brown) + wc(E(400, 262, 16, 16), C.ochre, { w: 3.5 }) +
    [372, 400, 428].map(x => line(`M${x} 232l${(x - 400) / 3} -34`, 4)).join('') +
    person(110, 400, 1.25, C.terra, 0) + person(220, 404, 1.25, C.navy, 1) + person(560, 404, 1.25, C.olive, 1) + person(680, 400, 1.25, C.peach, 0) +
    cam(130, 300) + cam(580, 296) + line('M150 328v20M600 324v20', 4) +
    [[90, 280], [700, 270], [250, 290]].map(([x, y]) => `<path d="M${x} ${y}l8 -18l8 18l18 8l-18 8l-8 18l-8 -18l-18 -8Z" fill="${C.white}" stroke="${K}" stroke-width="2.5"/>`).join(''));

  S.housing = () => wrap('ho', '공사 크레인이 선 아파트 단지와 시세 전광판',
    sky(C.sky, C.sky2) + cloud(620, 90, .8) +
    apt(40, 320, 130, 250, C.wall) + apt(190, 320, 120, 200, C.peach) + apt(480, 320, 130, 230, '#d9c39a') + apt(630, 320, 140, 270, C.wall2) +
    line('M370 320V60M330 70h190M370 60l-40 10M500 70v60', 6) + wc(R(486, 130, 28, 24), C.ochre, { w: 3.5 }) +
    ground(318, '#b79d76') +
    wc(R(300, 200, 170, 90), '#2f3f4a') + tx(385, 232, 20, '평균 시세', C.cream) + line('M318 276l30 -12l26 6l30 -22l40 -18', 5, C.red) + wc(`M436 222l18 -4l-6 18Z`, C.red, { w: 2.5 }) +
    person(260, 390, 1.1, C.navy, 0) + person(540, 392, 1.1, C.terra, 1) + person(620, 396, 1, C.sage, 0));

  S.hospital = () => wrap('hs', '응급실 앞에 멈춘 구급차와 기다리는 사람들',
    sky('#eacb9c', '#d9a274') +
    wc(R(150, 60, 500, 260), C.cream) + [0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].map(i => wc(R(176 + i * 78, 120 + r * 52, 46, 30), '#9fb0b0', { w: 3 })).join('')).join('') +
    wc(R(340, 70, 120, 40), C.white, { w: 4 }) + `<path d="M392 76h16v12h12v16h-12v12h-16v-12h-12v-16h12Z" transform="translate(-2 -4) scale(1 .9)" fill="${C.green}" stroke="${K}" stroke-width="2.5"/>` +
    wc(R(330, 250, 140, 70), C.red) + tx(400, 296, 24, '응급실', C.white) +
    ground(318, '#b9a37c') +
    wc(`M520 360v-62h120l40 30v32Z`, C.white, { w: 4.5 }) + wc(R(530, 312, 60, 12), C.red, { w: 3 }) + wc(R(600, 306, 30, 22), C.blue, { w: 3 }) + wc(R(560, 286, 26, 14), C.terra, { w: 3 }) +
    wc(E(560, 364, 14, 14), '#3a3a32', { w: 3.5 }) + wc(E(650, 364, 14, 14), '#3a3a32', { w: 3.5 }) +
    person(120, 380, 1.1, C.dgray, 0) + person(200, 388, 1.05, C.olive, 0) + person(290, 384, 1.1, C.navy, 1) + person(740, 388, 1.05, C.terra, 0));

  S.port = () => wrap('po', '컨테이너가 쌓인 항구와 멈춰 선 화물차',
    sky(C.sky, C.dusk) + wc(R(-10, 200, 820, 60), C.blue, { noline: true }) + line('M40 226h60M200 240h80M600 230h70', 3, C.cream) +
    wc(`M560 210h200l-20 28h-170Z`, C.navy) + wc(R(600, 186, 40, 24), C.cream, { w: 3.5 }) +
    line('M120 260V70h110M120 70l-30 20M200 70v60', 7) +
    ground(260, '#b0a284') +
    box(60, 220, C.terra) + box(190, 220, C.sage) + box(120, 170, C.ochre) + box(320, 220, C.navy) + box(250, 170, C.red) + box(320, 170, C.olive) +
    truck(470, 370, C.terra) + truck(640, 360, C.navy) +
    person(120, 392, 1.1, C.sage, 0) + person(220, 396, 1.1, C.ochre, 1));

  S.stocks = () => wrap('st', '증권거래소 시세판 앞에 모인 투자자들',
    `<rect width="800" height="400" fill="#c79e6a"/>` + wc(R(-10, -10, 820, 260), '#d9b884', { noline: true }) +
    wc(R(70, 30, 660, 200), '#2b343a') + tx(400, 70, 26, '종합주가지수', C.cream) +
    [[120, 160, 40, 1], [160, 140, 50, 1], [200, 130, 40, 0], [240, 150, 46, 0], [280, 170, 34, 0], [320, 150, 30, 1], [360, 120, 52, 1], [400, 110, 30, 0], [440, 128, 40, 0], [480, 150, 44, 0], [520, 160, 30, 1], [560, 130, 44, 1], [600, 110, 36, 1], [640, 100, 30, 0]].map(([x, y, h, up]) => line(`M${x + 9} ${y - 10}v${h + 20}`, 2.5, C.cream) + wc(R(x, y, 18, h), up ? C.red : C.blue, { w: 2.5 })).join('') +
    line('M100 214h600', 2.5, C.gray) +
    person(110, 380, 1.2, C.navy, 1) + person(230, 388, 1.2, C.terra, 0) + person(360, 380, 1.2, C.sage, 2) + person(490, 390, 1.2, C.ochre, 0) + person(620, 382, 1.2, C.dgray, 1) + person(730, 392, 1.2, C.peach, 0) +
    wc(R(222, 310, 18, 28), '#2f3f4a', { w: 3 }) + wc(R(482, 312, 18, 28), '#2f3f4a', { w: 3 }));

  S.market = () => wrap('mk', '장바구니를 든 시민과 가격표가 붙은 시장 가판대',
    sky('#f0d3a0', '#e2a978') +
    [0, 1, 2].map(i => {
      const x = 30 + i * 260;
      return wc(`M${x} 150h230l-20 -50h-190Z`, [C.red, C.sage, C.ochre][i]) + [1, 2, 3].map(k => line(`M${x + 20 + k * 47} 100l-${8 - k * 2} 50`, 3)).join('') +
        line(`M${x + 10} 150v170M${x + 220} 150v170`, 6) + wc(R(x, 250, 230, 70), C.brown) +
        [0, 1, 2, 3].map(k => wc(E(x + 36 + k * 52, 240, 22, 16), [C.red, C.ochre, C.green, C.peach][(k + i) % 4], { w: 3.5 })).join('') +
        wc(R(x + 70, 176, 90, 40), C.white, { w: 3.5 }) + tx(x + 115, 205, 22, ['3,980', '7,500', '12,900'][i], C.red);
    }).join('') +
    ground(320, '#c2a77a') +
    person(180, 392, 1.15, C.navy, 0) + wc(`M206 352h40l-6 34h-28Z`, C.ochre, { w: 3.5 }) + line('M212 352q14 -20 28 0', 3.5) +
    person(470, 396, 1.1, C.terra, 0) + person(620, 390, 1.15, C.olive, 1));

  S.farm = () => wrap('fa', '수확을 마친 논과 쌓인 쌀 포대',
    sky('#f2d7a0', '#e5b27e') + wc(E(150, 80, 34, 34), '#f6c867') + cloud(560, 90, .9) +
    wc(`M-10 200l200 -60l200 40l220 -70l200 60V260H-10Z`, '#9aa765') +
    wc(`M-10 230H810V410H-10Z`, '#d8b45c') + [0, 1, 2, 3, 4, 5].map(r => line(`M-10 ${250 + r * 26}q410 -12 820 0`, 2.5, '#a8853f')).join('') +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => line(`M${40 + i * 50} ${300 - (i % 2) * 6}v-26m0 0l-8 -10m8 10l8 -10`, 3, '#8a6a2a')).join('') +
    [[520, 300], [580, 300], [640, 300], [550, 262], [610, 262]].map(([x, y]) => wc(rr(x, y, 56, 40, 10), C.cream, { w: 4 }) + tx(x + 28, y + 27, 15, '쌀')).join('') +
    wc(R(320, 270, 80, 46), C.red, { w: 4 }) + wc(R(380, 246, 40, 30), C.cream, { w: 3.5 }) + wc(E(340, 324, 20, 20), '#3a3a32', { w: 4 }) + wc(E(404, 328, 14, 14), '#3a3a32', { w: 3.5 }) +
    person(720, 380, 1.15, C.olive, 0, { hc: '#e9d8b0' }) + person(470, 388, 1.1, C.terra, 1));

  S.storm = () => wrap('sm', '비바람이 몰아치는 물에 잠긴 거리',
    `<rect width="800" height="400" fill="#8b9a9a"/>` + cloud(200, 90, 1.6, '#6e7676') + cloud(560, 70, 1.8, '#5f6767') +
    apt(60, 300, 120, 200, C.gray) + apt(600, 300, 140, 220, '#9a917f') +
    wc(`M330 300l40 -120l-14 0l30 -60`, 'none', { w: 5 }) +
    tree(260, 300, 1.1, C.green).replace(/<path/g, '<path transform="rotate(14 260 300)"') +
    wc(`M-10 300q200 -10 410 0t420 0V410H-10Z`, C.blue) + line('M60 340q30 -8 60 0M300 360q40 -8 80 0M560 340q30 -8 60 0', 3, C.cream) +
    person(470, 372, 1.15, C.ochre, 1) + `<path d="M480 304q30 -26 64 -6l-30 -14z" fill="${C.red}" stroke="${K}" stroke-width="4"/>` + line('M488 318l30 -28', 4) +
    Array.from({ length: 34 }, (_, i) => line(`M${(i * 53) % 820} ${(i * 37) % 300}l-14 30`, 2.5, C.cream)).join(''));

  S.summit = () => wrap('su', '두 나라 대표단이 마주 앉은 정상회담장',
    `<rect width="800" height="400" fill="#c9a774"/>` + wc(R(-10, -10, 820, 240), '#e2c99a', { noline: true }) +
    wc(R(240, 40, 320, 140), C.cream) + [0, 1, 2, 3].map(i => wc(R(266 + i * 74, 60, 50, 100), '#b9cbd0', { w: 3.5 })).join('') +
    line('M200 230V60', 5) + wc(`M200 60h64q-6 18 0 36h-64Z`, C.sage, { w: 4 }) + wc(E(232, 78, 9, 9), C.white, { w: 2.5 }) +
    line('M600 230V60', 5) + wc(`M600 60h-64q6 18 0 36h64Z`, C.blue, { w: 4 }) + wc(R(556, 70, 22, 16), C.ochre, { w: 2.5 }) +
    person(300, 300, 1.2, C.navy, 0) + person(500, 300, 1.2, C.dgray, 0) + line('M316 262l78 -14M484 262l-78 -14', 5) + wc(E(400, 248, 10, 8), C.skin, { w: 3 }) +
    wc(`M120 300h560l30 60H90Z`, C.brown) + wc(E(400, 312, 30, 8), C.sage, { w: 3 }) +
    wc(R(200, 312, 60, 30), C.white, { w: 3 }) + wc(R(540, 312, 60, 30), C.white, { w: 3 }) +
    person(140, 400, 1.2, C.terra, 0) + person(660, 400, 1.2, C.olive, 0));

  S.vote = () => wrap('vo', '투표소 앞에 줄을 선 유권자들',
    `<rect width="800" height="400" fill="#c79e6a"/>` + wc(R(-10, -10, 820, 260), '#e6d1a6', { noline: true }) +
    wc(R(250, 20, 300, 50), C.navy) + tx(400, 56, 28, '투 표 소', C.cream) +
    [0, 1, 2].map(i => wc(R(80 + i * 120, 110, 90, 170), [C.sage, C.blue, C.sage][i], { w: 4.5 }) + wc(R(86 + i * 120, 116, 78, 60), C.cream, { w: 3 })).join('') +
    wc(R(520, 210, 120, 110), C.white, { w: 5 }) + wc(R(556, 204, 48, 10), K, { w: 2 }) + wc(R(566, 170, 30, 40), C.cream, { w: 3.5 }) + line('M574 186l8 8l12 -16', 3.5, C.red) +
    ground(320, '#b99a6c') +
    person(470, 390, 1.15, C.terra, 1) + person(680, 392, 1.1, C.navy, 0) + person(740, 396, 1.05, C.ochre, 0) + person(130, 396, 1.1, C.olive, 0) + person(260, 392, 1.1, C.peach, 0));

  S.park = () => wrap('pk', '공원 벤치의 어르신과 유모차를 끄는 부모',
    sky('#f3dcaa', '#e8b682') + wc(E(660, 80, 34, 34), '#f6c867') + cloud(200, 100, 1) +
    apt(40, 250, 110, 150, C.wall) + apt(650, 250, 120, 170, C.peach) +
    ground(250, C.sage) + tree(240, 260, 1.2, C.green) + tree(560, 262, 1.1) +
    wc(R(280, 300, 160, 16), C.brown, { w: 4 }) + wc(R(280, 270, 160, 14), C.brown, { w: 4 }) + line('M294 316v30M426 316v30', 5) +
    person(330, 316, 1, C.dgray, 0, { hc: '#e9e2d0' }) + person(390, 316, 1, C.olive, 0, { hc: '#d8d0bc' }) +
    person(560, 380, 1.1, C.terra, 0) + wc(`M590 340h60q6 -40 -30 -40h-30Z`, C.blue, { w: 4 }) + line('M576 334l14 6', 4) + wc(E(600, 372, 10, 10), '#3a3a32', { w: 3 }) + wc(E(640, 372, 10, 10), '#3a3a32', { w: 3 }) +
    person(150, 386, .75, C.ochre, 2) + person(200, 392, .7, C.red, 1));

  S.school = () => wrap('sc', '운동장이 보이는 학교 건물과 교사',
    sky(C.sky, C.sky2) + cloud(620, 80, .8) +
    wc(R(140, 90, 520, 190), C.cream) + [0, 1].map(r => [0, 1, 2, 3, 4, 5, 6].map(i => wc(R(160 + i * 70, 112 + r * 70, 46, 40), '#9fb0b0', { w: 3 })).join('')).join('') +
    wc(R(370, 50, 60, 50), C.wall2) + wc(E(400, 74, 16, 16), C.white, { w: 3 }) + line('M400 64v10l7 5', 3) +
    ground(280, '#d6b787') +
    wc(R(40, 300, 70, 90), '#2f5a3e', { w: 4 }) + line('M52 322h44M52 340h30', 3, C.cream) +
    person(150, 390, 1.15, C.navy, 1) +
    person(330, 380, .75, C.terra, 2) + person(400, 376, .7, C.ochre, 1) + person(470, 382, .75, C.sage, 2) + person(560, 378, .7, C.blue, 0) +
    wc(E(640, 380, 16, 16), C.white, { w: 3.5 }));

  S.rocket = () => wrap('ro', '발사대에서 솟아오르는 우주 발사체',
    sky('#d9e0d6', '#a9c0c8') + cloud(180, 90, .9) +
    wc(`M380 300V120l20 -60l20 60V300Z`, C.white) + wc(R(380, 160, 40, 16), C.terra, { w: 3 }) + wc(`M380 260l-24 40h24ZM420 260l24 40h-24Z`, C.navy, { w: 4 }) +
    line('M470 300V90M470 120h-50M470 200h-50', 6) +
    wc(`M330 380q-30 -60 40 -70q30 -30 60 0q70 10 40 70Z`, C.cream, { w: 4 }) + wc(`M380 312q20 30 40 0q0 20 -20 34q-20 -14 -20 -34Z`, C.ochre, { w: 3.5 }) +
    ground(330, '#a9a079') +
    person(110, 390, 1.1, C.navy, 2) + person(190, 394, 1, C.terra, 1) + person(640, 392, 1.1, C.sage, 2) + person(720, 388, 1.05, C.ochre, 0));

  S.plant = () => wrap('pl', '발전소 냉각탑과 송전탑이 선 해안',
    sky('#f0d7a6', '#dba477') + wc(R(-10, 270, 820, 40), C.blue, { noline: true }) +
    wc(`M120 270q20 -80 0 -160h110q-20 80 0 160Z`, C.cream) + wc(`M280 270q20 -70 0 -140h100q-20 70 0 140Z`, C.cream) +
    cloud(210, 90, .9, '#ece2cf') + cloud(360, 110, .8, '#ece2cf') +
    wc(R(420, 200, 160, 70), C.gray) + wc(E(500, 200, 40, 30), C.wall2, { w: 4 }) +
    line('M660 300l30 -200l30 200M670 240h40M664 270h52M678 170h24M640 140h100', 5) + line('M740 140q60 30 80 20M640 140q-30 40 -60 50', 2.5) +
    ground(300, '#b9a37c') +
    person(200, 390, 1.1, C.navy, 0) + person(520, 392, 1.1, C.ochre, 1));

  S.stage = () => wrap('sg', '조명이 비추는 경기장과 환호하는 관중',
    `<rect width="800" height="400" fill="#3f4a5a"/>` +
    [[120, C.ochre], [400, C.cream], [680, C.ochre]].map(([x, c]) => `<path d="M${x} 0l-120 300h240Z" fill="${c}" opacity=".22"/>` + wc(rr(x - 26, 4, 52, 24, 6), C.gray, { w: 3.5 })).join('') +
    wc(`M-10 220q410 -60 820 0V300H-10Z`, C.red) + wc(R(260, 180, 280, 60), C.cream) + tx(400, 222, 28, '세계 대회', C.navy) +
    ground(300, C.green) + line('M-10 340q410 -20 820 0', 4, C.cream) +
    person(80, 400, 1.2, C.terra, 2) + person(200, 404, 1.2, C.sage, 2) + person(320, 400, 1.2, C.ochre, 1) + person(480, 404, 1.2, C.blue, 2) + person(600, 400, 1.2, C.peach, 1) + person(720, 404, 1.2, C.red, 2) +
    [[150, 120, C.red], [260, 90, C.ochre], [540, 80, C.sage], [660, 130, C.red]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="10" height="16" rx="2" fill="${c}" stroke="${K}" stroke-width="2" transform="rotate(${x % 50} ${x} ${y})"/>`).join(''));

  S.rumor = () => wrap('ru', '불 꺼진 복도에서 서류 봉투를 건네며 수군대는 두 사람',
    `<rect width="800" height="400" fill="#4a3e36"/>` + wc(R(-10, -10, 820, 280), '#5e5046', { noline: true }) +
    wc(R(560, 40, 160, 180), '#2f3f4a') + line('M640 40v180M560 130h160', 5) + wc(E(680, 90, 22, 22), '#e9d8b0', { w: 3 }) +
    `<path d="M560 220l-260 180h420l60 -180Z" fill="#e9d8b0" opacity=".16"/>` +
    [0, 1].map(i => wc(R(90 + i * 190, 80, 110, 190), C.dbrown, { w: 4 }) + wc(E(180 + i * 190, 180, 6, 6), C.ochre, { w: 2.5 })).join('') +
    ground(300, '#6e5a48') +
    person(420, 360, 1.25, C.dgray, 0) + person(540, 360, 1.25, C.navy, 1) +
    wc(R(470, 270, 50, 34), C.ochre, { w: 3.5 }) + line('M470 274l25 16l25 -16', 2.5) +
    `<ellipse cx="480" cy="372" rx="160" ry="12" fill="#000" opacity=".2"/>`);

  S.cabinet = () => wrap('cb', '긴 탁자에 둘러앉은 국무회의',
    `<rect width="800" height="400" fill="#c9a774"/>` + wc(R(-10, -10, 820, 230), '#e0c592', { noline: true }) +
    wc(R(300, 30, 200, 110), C.cream) + wc(E(400, 85, 34, 34), C.ochre, { w: 4 }) + flag(150, 220, 160) + flag(620, 220, 160) +
    person(400, 246, 1.1, C.navy, 0) +
    [[200, C.terra], [280, C.sage], [520, C.olive], [600, C.dgray]].map(([x, c]) => person(x, 262, 1, c, 0)).join('') +
    wc(`M120 250h560l60 90H60Z`, C.brown) + [190, 290, 400, 510, 610].map(x => wc(R(x - 26, 274, 52, 30), C.white, { w: 3 })).join('') +
    [230, 570].map(x => wc(E(x, 300, 10, 7), C.cream, { w: 3 })).join('') +
    person(150, 404, 1.25, C.blue, 0) + person(650, 404, 1.25, C.terra, 0));

  S['ai-office'] = () => wrap('ai', '빈자리가 늘어난 사무실과 화면 속 인공지능',
    `<rect width="800" height="400" fill="#c9b28a"/>` + wc(R(-10, -10, 820, 220), '#dccaa4', { noline: true }) +
    [0, 1, 2].map(i => wc(R(60 + i * 250, 50, 180, 90), '#9fb0b0', { w: 4 }) + line(`M${150 + i * 250} 50v90`, 3)).join('') +
    ground(330, '#a88b62') + person(66, 276, 1, C.navy, 0) +
    [0, 1, 2, 3].map(i => {
      const x = 40 + i * 190;
      return wc(R(x, 270, 160, 20), C.brown, { w: 4 }) + line(`M${x + 14} 290v60M${x + 146} 290v60`, 5) + wc(R(x + 50, 200, 70, 60), '#2f3f4a', { w: 4 }) + line(`M${x + 85} 260v10`, 4) +
        (i === 1 ? wc(rr(x + 64, 212, 42, 34, 8), C.sage, { w: 3 }) + `<circle cx="${x + 78}" cy="${228}" r="4" fill="${K}"/><circle cx="${x + 92}" cy="${228}" r="4" fill="${K}"/>` : line(`M${x + 60} 216h50M${x + 60} 230h36`, 3, C.cream));
    }).join('') +
    wc(R(440, 226, 70, 44), C.ochre, { w: 4 }) + tx(475, 255, 15, '짐') + person(560, 404, 1.2, C.terra, 0) + person(700, 400, 1.1, C.olive, 1));
  return S;
})();
