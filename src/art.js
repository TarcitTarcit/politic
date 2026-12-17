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
  S.title = () => wrap('t', '폭발 다음 날 아침, 연기가 걷히는 국회의사당',
    sky(C.sky, C.dusk) + wc(E(640, 90, 42, 42), '#f6c867') + cloud(200, 120, 1.1, '#e8d6b8') + cloud(330, 80, .8, '#dcc6a5') +
    ground(300, C.olive) +
    wc(R(230, 190, 340, 110), C.cream) +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => wc(R(248 + i * 40, 206, 14, 94), C.wall, { w: 3.5 })).join('') +
    wc(R(214, 176, 372, 18), C.wall2) +
    wc(`M300 176q100 -112 200 0Z`, '#b9a37c') + line('M330 150q70 -40 140 0', 3.5) +
    wc(`M462 118q30 -40 70 -40q20 -40 64 -20q40 -10 44 26q26 10 6 34q-90 20 -184 0Z`, '#b8ab98', { w: 4 }) +
    wc(`M500 92q16 -40 52 -36q14 -34 50 -14`, 'none', { w: 4 }) +
    wc(R(480, 210, 40, 24), C.dgray, { w: 3.5 }) + line('M488 214l10 16M510 212l-6 18', 3) +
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

  return S;
})();
