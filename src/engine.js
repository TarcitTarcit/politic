// ===== 지정생존자 : 게임 엔진 (DOM 없음) =====
const STATS = [
  ['sup', '지지율'], ['eco', '경제'], ['wel', '민생·복지'],
  ['sec', '안보·외교'], ['asm', '국회 관계'], ['bud', '나라 살림']
];
const HIDDEN = [['med', '언론 관계'], ['cro', '측근 리스크'], ['leg', '역사적 유산']];
const VIS = STATS.map(s => s[0]);

const SCENARIOS = [
  { t: '경기 침체 한가운데', d: '성장률 0%대, 청년 실업이 역대 최고다.', fx: { eco: -15, wel: -6 } },
  { t: '호황의 끝물', d: '수출은 좋지만 나라 곳간이 비어 간다.', fx: { eco: 10, bud: -14 } },
  { t: '안보 위기 직후', d: '북율의 핵실험으로 접경 지역이 술렁인다.', fx: { sec: -14, sup: 4 } },
  { t: '극심한 양극화', d: '집값과 물가에 서민들의 한숨이 깊다.', fx: { wel: -14, eco: 4 } },
  { t: '비교적 평온한 시기', d: '큰 위기는 없지만 개혁 과제가 쌓여 있다.', fx: { leg: -6 } }
];

const TONES = [
  { l: '통합', d: '야당에 손을 내민다', fx: 'asm+2 sup-1' },
  { l: '개혁', d: '낡은 관행을 바꾸겠다', fx: 'leg+1 asm-1 sup+1' },
  { l: '성장', d: '경제를 살리겠다', fx: 'eco+1 med+1' }
];

const PRIORITIES = [
  ['eco', '경제 살리기'], ['wel', '민생 챙기기'], ['sec', '안보·외교'], ['asm', '야당과 대화']
];

// 효과 표기: 'sup+2 eco-1' → 레벨 1~3의 무작위 폭
const LV = [[1, 2], [3, 6], [7, 12], [13, 18]];
function parseFx(str) {
  const out = [];
  if (!str) return out;
  for (const tok of str.trim().split(/\s+/)) {
    const m = tok.match(/^([a-z]+)([+-])(\d)$/);
    if (!m) throw new Error('bad fx ' + tok);
    out.push({ k: m[1], s: m[2] === '+' ? 1 : -1, lv: +m[3] });
  }
  return out;
}

// ===== 이벤트 =====
// q: 고정 분기, w: 무작위 가중치(0이면 무작위 풀 제외), cond(s): 등장 조건, crisis: 위기 이벤트
// 선택지: l 라벨, fx 효과, hd 헤드라인, m 요약문 문장, ev 회피 선택, lean 지지층 성향(c 보수/p 진보),
//         fl 플래그, chain [이벤트id, 몇 분기 뒤, 확률], pen 감점, x(s,rng) 특수 처리
const EVENTS = [
  // ---- 허니문기 ----
  { id: 'cabinet', q: 1, t: '첫 내각 인선', tag: '정기',
    b: '총리와 장관 18명을 지명해야 한다. 캠프 공신들은 자리를 기대하고, 야당은 "코드 인사면 청문회에서 낙마시키겠다"고 벼른다.',
    ch: [
      { l: '캠프 측근 중심으로', fx: 'asm-1 cro+3 sup+1', fl: ['crony_cabinet'], hd: '"믿을 사람과 함께" 측근 중심 내각 출범', m: '믿을 만한 측근들로 첫 내각을 꾸렸다' },
      { l: '야당 인사도 고루 기용', fx: 'asm+2 sup-1 med+1', hd: '야당 출신 장관 3명 깜짝 발탁', m: '야당 인사까지 고루 품은 내각으로 출발했다' },
      { l: '관료·전문가 위주', fx: 'eco+1 med+1 leg-1', fl: ['expert_cabinet'], hd: '"실무형 내각" 관료 출신이 절반 넘어', m: '정치색을 뺀 실무형 내각으로 출발했다' }
    ] },
  { id: 'press100', q: 2, t: '취임 100일 기자회견', tag: '정기',
    b: '기자 한 명이 묻는다. "공약 이행률이 30%에 그쳤다는 평가가 있습니다." 전국에 생중계되고 있다.',
    ch: [
      { l: '솔직하게 부족함을 인정한다', fx: 'med+2 sup-1', hd: '대통령 "아직 부족하다, 더 뛰겠다"', m: '취임 100일 회견에서 부족함을 솔직히 인정해 신선하다는 평을 들었다' },
      { l: '성과를 숫자로 강조한다', fx: 'sup+1 med-1', chain: ['factcheck', 1, 0.6], hd: '대통령 "일자리 12만 개 늘었다"', m: '취임 100일 회견에서 성과를 자신 있게 내세웠다' },
      { l: '질문을 받지 않고 발표만 한다', fx: 'sup-1 med-2', ev: true, fl: ['no_talk'], hd: '질문 없는 기자회견… "불통" 비판', m: '질문을 받지 않은 100일 회견으로 불통 논란을 자초했다' }
    ] },
  { id: 'wage', q: 3, t: '최저임금 결정', tag: '정기',
    b: '최저임금위원회가 노사 대립 끝에 공을 정부로 넘겼다. 노동계는 15% 인상, 소상공인은 동결을 요구한다.',
    ch: [
      { l: '두 자릿수 인상', fx: 'wel+2 eco-1', lean: 'p', chain: ['closures', 2, 1], hd: '최저임금 12.4% 인상 확정', m: '최저임금을 두 자릿수로 올리며 노동자 편에 섰다' },
      { l: '물가 수준만 인상', fx: 'wel+1', hd: '최저임금 3.1% 인상… 노사 모두 불만', m: '최저임금을 물가만큼 올리는 절충을 택했다' },
      { l: '동결', fx: 'eco+1 sup-1', lean: 'c', fl: ['wage_freeze'], hd: '최저임금 사상 첫 동결', m: '최저임금을 동결해 노동계의 거센 반발을 샀다' }
    ] },
  { id: 'prosecution', q: 4, t: '수사기관 개혁', tag: '공약',
    b: '대선 공약이었던 "검찰 수사권 분리"를 추진할 시점이다. 검찰총장이 "수사 공백이 생긴다"며 공개 반발했다.',
    ch: [
      { l: '법안 강행 처리', fx: 'asm-2 leg+2 sup+1', lean: 'p', chain: ['prosecutor_quit', 1, 1], hd: '수사권 분리법, 야당 퇴장 속 통과', m: '야당의 반대를 무릅쓰고 수사권 분리법을 밀어붙였다' },
      { l: '여야 합의안으로 완화', fx: 'asm+1 sup-1 leg+1', hd: '수사권 조정, 여야 합의로 일부 통과', m: '수사기관 개혁을 여야 합의안으로 절충했다' },
      { l: '공약 철회', fx: 'sup-2 med+1', lean: 'c', fl: ['broken_promise'], hd: '대통령, 수사권 분리 공약 철회', m: '핵심 공약이던 수사권 분리를 스스로 거둬들였다' }
    ] },

  // ---- 본게임: 경제·민생 ----
  { id: 'housing', w: 3, cond: s => s.v.eco >= 40, t: '서경 집값 폭등', tag: '부동산',
    b: '서경 아파트 값이 1년 새 18% 올랐다. "영끌족"과 "벼락 거지"가 동시에 실검에 오른다.',
    ch: [
      { l: '강력한 대출 규제', fx: 'wel+1 eco-1', lean: 'p', chain: ['housing_freeze', 2, 1], hd: '정부, 초강력 대출 규제 발표', m: '집값 폭등에 강력한 대출 규제로 맞섰다' },
      { l: '신도시 공급 확대', fx: 'bud-2 sup+1', chain: ['supply_check', 3, 1], hd: '"수도권 30만 호 공급" 신도시 발표', m: '집값을 잡겠다며 대규모 신도시 공급을 약속했다' },
      { l: '시장에 맡긴다', fx: 'eco+1 sup-2', lean: 'c', fl: ['housing_neglect'], hd: '정부 "시장 개입 최소화"… 청년층 분노', m: '치솟는 집값을 시장에 맡겨 청년층의 등을 돌리게 했다' }
    ] },
  { id: 'jeonse', w: 3, cond: s => s.f.housing_neglect || s.v.wel < 40, t: '전세사기 피해 확산', tag: '민생', crisis: true,
    b: '빌라 수천 채를 가진 임대인이 잠적해 청년 세입자 3천 명이 보증금을 돌려받지 못하게 됐다. 피해자들이 광장에 모였다.',
    ch: [
      { l: '국가가 보증금 선지급', fx: 'wel+2 bud-2 asm-1', lean: 'p', hd: '"국가가 먼저 돌려준다" 전세사기 선지급', m: '전세사기 피해자들에게 국가가 보증금을 먼저 내줬다' },
      { l: '특별법으로 저리 대출 지원', fx: 'wel+1 bud-1', hd: '전세사기 특별법 국회 통과', m: '전세사기 특별법으로 피해자들의 숨통을 틔웠다' },
      { l: '개인 간 계약 문제로 선 긋기', fx: 'sup-2 wel-1', ev: true, lean: 'c', hd: '정부 "사적 계약에 세금 못 써"', m: '전세사기를 개인 간 문제라며 외면했다' }
    ] },
  { id: 'birth', q: 6, t: '합계출산율 0.68 쇼크', tag: '인구',
    b: '통계청이 역대 최저 출산율을 발표했다. 해외 언론은 "인류 최초로 사라지는 나라"라고 보도했다.',
    ch: [
      { l: '출생아 1인당 1억 지원', fx: 'sup+1 bud-3', hd: '"아이 낳으면 1억" 파격 대책', m: '출생아 1인당 1억 원이라는 파격적인 현금 지원을 내놨다' },
      { l: '돌봄·주거·근로시간 구조 개혁', fx: 'bud-1 eco-1 leg+3', hd: '주 4.5일제·공공 돌봄 확대… "30년짜리 처방"', m: '저출산에 돌봄과 근로시간을 바꾸는 긴 처방을 택했다' },
      { l: '이민 확대 카드', fx: 'eco+1 sup-1 leg+1', chain: ['immigrant', 2, 1], hd: '이민청 신설, 연 20만 명 유치', m: '인구 절벽 대책으로 이민 문호를 활짝 열었다' },
      { l: '인구전략위원회에 위임', fx: '', ev: true, hd: '인구위원회 출범… "또 위원회냐"', m: '저출산 대책을 위원회에 넘겼다' }
    ] },
  { id: 'medical', q: 7, t: '의대 증원과 전공의 집단 사직', tag: '의료', crisis: true,
    b: '지방 응급실이 문을 닫는 가운데 정부가 의대 정원 2천 명 증원을 발표하자, 전공의 9천 명이 사직서를 냈다.',
    ch: [
      { l: '원칙 고수, 업무 복귀 명령', fx: 'sup+1 wel-1', chain: ['med_gap', 2, 1], hd: '정부 "증원 물러설 수 없다"', m: '의대 증원 원칙을 고수하며 의사들과 정면으로 맞섰다' },
      { l: '증원 규모 축소로 타협', fx: 'wel+1', fl: ['med_compromise'], hd: '의대 증원 1천 명으로 축소 합의', m: '의대 증원 규모를 줄이는 타협으로 의료 대란을 피했다' },
      { l: '증원 철회', fx: 'wel+1 sup-2', ev: true, fl: ['caved'], hd: '의대 증원 전격 철회', m: '의사들의 반발에 의대 증원을 철회했다' }
    ] },
  { id: 'midterm', q: 8, t: '중간선거', tag: '선거',
    b: '임기 2년 차 총선이 다가왔다. 이번 결과가 남은 임기의 국회 지형을 정한다. 어떤 메시지로 선거를 치를까?',
    ch: [
      { l: '국정 성과를 앞세운다', fx: '', x: (s, r) => midterm(s, r, (s.v.eco + s.v.wel) / 2 - 50) },
      { l: '야당 심판론', fx: 'asm-1', x: (s, r) => midterm(s, r, 3) },
      { l: '선거와 거리를 둔다', fx: 'med+1', x: (s, r) => midterm(s, r, -4) }
    ] },
  { id: 'pension', q: 9, t: '국민연금 고갈 전망', tag: '연금',
    b: '정부 계산으로는 국민연금 기금이 2055년에 바닥난다. 20대는 "내기만 하고 못 받는다", 60대는 "깎으면 안 된다"고 맞선다.',
    ch: [
      { l: '더 내고 덜 받는 개혁', fx: 'sup-2 bud+2 leg+3', fl: ['pension_reform'], hd: '연금 개혁안 통과… "욕먹을 각오했다"', m: '지지율을 깎아 먹으면서도 더 내고 덜 받는 연금 개혁을 해냈다' },
      { l: '보험료만 소폭 인상', fx: 'sup-1 bud+1 leg+1', hd: '보험료 1%p 인상… "반쪽 개혁"', m: '연금 보험료를 조금 올리는 반쪽 개혁에 그쳤다' },
      { l: '다음 정부로 넘긴다', fx: '', ev: true, pen: 4, fl: ['pension_dodge'], hd: '연금 개혁 결국 차기로', m: '연금 개혁을 다음 정부로 넘겼다' }
    ] },
  { id: 'chip', w: 3, t: '대륙국 반도체 소재 수출 통제', tag: '통상', crisis: true,
    b: '대륙국이 한율의 동맹국 반도체 동맹 참여를 문제 삼아 핵심 소재 수출을 막았다. 주가가 이틀 새 8% 빠졌다.',
    ch: [
      { l: '동맹국 편에 선다', fx: 'sec+1 eco-2', lean: 'c', hd: '"동맹과 함께" 대륙국 압박에 정면 대응', m: '대륙국의 수출 통제에도 동맹국 편에 섰다' },
      { l: '대륙국과 물밑 협상', fx: 'eco+1 sec-1', lean: 'p', fl: ['china_deal'], hd: '대륙국과 물밑 협상… 소재 수출 재개', m: '대륙국과의 물밑 협상으로 반도체 소재를 되찾았다' },
      { l: '소재 국산화에 10조 투입', fx: 'bud-2 eco+1 leg+1', hd: '"소재 독립" 10조 투입', m: '10조 원을 들여 반도체 소재 국산화에 나섰다' }
    ] },
  { id: 'region', q: 10, t: '지방 소멸과 수도 이전론', tag: '균형발전',
    b: '인구의 절반이 수도권에 산다. 군 단위 지역 40%가 "소멸 위험"으로 분류됐고, 지방 의원들이 행정수도 완성을 요구한다.',
    ch: [
      { l: '국회·대통령실 이전 추진', fx: 'leg+2 sup-1 bud-1', hd: '대통령실·국회 세종 이전 발표', m: '대통령실과 국회를 옮기는 행정수도 완성을 선언했다' },
      { l: '공공기관 2차 이전', fx: 'bud-1 wel+1', hd: '공공기관 150곳 2차 지방 이전', m: '공공기관 2차 지방 이전으로 균형발전에 힘을 보탰다' },
      { l: '메가시티 경쟁력이 우선', fx: 'eco+1 wel-1 leg-1', hd: '"수도권 경쟁력이 국가 경쟁력"', m: '지방 소멸보다 수도권 경쟁력을 앞세웠다' }
    ] },

  // ---- 본게임: 안보·외교·사회 갈등 ----
  { id: 'missile', w: 3, t: '북율 장거리 미사일 발사', tag: '안보', crisis: true,
    b: '북율인민국이 동해상으로 장거리 탄도미사일을 쏘아 올렸다. 발사 4시간 뒤 대통령 담화를 발표해야 한다.',
    ch: [
      { l: '강력 대응, 연합훈련 확대', fx: 'sec+2', lean: 'c', chain: ['border_clash', 2, 0.5], hd: '"도발엔 대가" 연합훈련 대폭 확대', m: '북율의 미사일 도발에 연합훈련 확대로 강하게 맞섰다' },
      { l: '대화 제의, 특사 파견', fx: 'sec-1', lean: 'p', chain: ['summit', 2, 1], hd: '도발 직후 대북 특사 파견 제안', m: '미사일 도발 직후 오히려 대화의 손을 내밀었다' },
      { l: '절제된 규탄 성명', fx: '', ev: true, hd: '정부 "깊은 유감" 성명', m: '미사일 도발에 절제된 성명으로 대응했다' }
    ] },
  { id: 'alliance', q: 11, t: '동맹국 방위비 5배 요구', tag: '외교',
    b: '대서양연방 대통령이 "무임승차는 끝났다"며 주둔군 분담금을 5배로 올리지 않으면 병력을 감축하겠다고 했다.',
    ch: [
      { l: '요구 수용', fx: 'sec+1 bud-2 sup-1', fl: ['pushover'], hd: '방위비 분담금 5배 인상 수용', m: '동맹국의 방위비 5배 요구를 그대로 받아들였다' },
      { l: '협상 장기화, 무기 구매로 절충', fx: 'bud-1', chain: ['renegotiate', 3, 1], hd: '방위비 협상 장기전 돌입', m: '방위비 협상을 무기 구매로 버티며 시간을 벌었다' },
      { l: '자주국방 선언', fx: 'sup+1 sec-2 bud-1 leg+1', hd: '"우리 안보는 우리가" 자주국방 선언', m: '동맹국의 압박에 자주국방을 선언했다' }
    ] },
  { id: 'history', w: 2, t: '열도국과의 과거사 배상 갈등', tag: '외교',
    b: '대법원이 식민지 시기 강제동원 피해자에게 열도국 기업이 배상하라고 판결했다. 열도국은 현금화 시 경제 보복을 예고했다.',
    ch: [
      { l: '판결 존중, 강제 집행 허용', fx: 'sup+1 eco-1 sec-1', chain: ['island_export', 1, 1], hd: '정부 "사법부 판단 존중"', m: '강제동원 배상 판결의 집행을 막지 않았다' },
      { l: '국내 재단이 대신 배상', fx: 'sec+1 eco+1 sup-2', hd: '"제3자 변제" 발표… 피해자 반발', m: '강제동원 배상을 국내 재단이 대신 갚는 해법을 택해 거센 반발을 샀다' },
      { l: '정상회담으로 공동 기금 협상', fx: '', x: (s, r) => r() < 0.3 + (s.v.sec - 40) / 100
          ? { fx: 'sec+2 leg+2 sup+1', hd: '한율·열도 공동 기금 합의, 역사적 타결', m: '열도국과 공동 기금에 합의하며 과거사 갈등을 풀었다' }
          : { fx: 'sec-1 sup-1', hd: '정상회담 빈손 종료', m: '과거사 해법을 찾으려던 정상회담이 빈손으로 끝났다' } }
    ] },
  { id: 'strike', w: 2, cond: s => true, t: '화물 노조 총파업', tag: '노동', crisis: true,
    weight: s => s.f.wage_freeze ? 3 : 1,
    b: '화물 기사의 최저 운임을 보장하던 제도가 끝나자 화물 노조가 총파업에 들어갔다. 항만 물동량이 평소의 20%로 떨어졌다.',
    ch: [
      { l: '업무개시명령 발동', fx: 'eco+1', lean: 'c', hd: '사상 첫 화물 업무개시명령', m: '화물 총파업에 업무개시명령으로 강경 대응했다' },
      { l: '최저 운임 제도 연장 합의', fx: 'wel+1 eco-1', lean: 'p', hd: '최저 운임 제도 3년 연장… 파업 철회', m: '최저 운임 제도를 연장하며 화물 파업을 대화로 풀었다' },
      { l: '장기전으로 방치', fx: 'eco-2', ev: true, chain: ['strike_recur', 1, 1], hd: '파업 2주째… 정부는 "지켜보겠다"', m: '화물 파업을 손 놓고 지켜봤다' }
    ] },
  { id: 'disaster', w: 2, t: '도심 대형 참사', tag: '재난', crisis: true,
    b: '축제 인파가 몰린 골목에서 압사 사고가 나 150여 명이 숨졌다. 경찰의 사전 대비가 없었다는 보도가 쏟아진다.',
    ch: [
      { l: '장관 경질, 독립 조사위 설치', fx: 'sup+1 asm+1 med+1 cro-1', hd: '행안부 장관 경질… 독립 조사위 출범', m: '대형 참사에 장관을 경질하고 독립 조사를 약속했다' },
      { l: '현장 책임자만 처벌', fx: 'sup-2 med-1', hd: '"현장 경찰 책임" 결론에 유족 반발', m: '대형 참사의 책임을 현장 책임자에게만 물어 비판을 받았다' },
      { l: '국가 애도 기간만 선포', fx: 'sup-1', ev: true, hd: '국가 애도 기간 선포… 책임론은 침묵', m: '대형 참사에 애도만 하고 책임은 묻지 않았다' }
    ] },
  { id: 'pandemic', w: 1, t: '신종 감염병 유행', tag: '보건', crisis: true,
    b: '해외에서 들어온 신종 호흡기 감염병의 하루 확진자가 3만 명을 넘었다. 병상이 빠르게 차고 있다.',
    ch: [
      { l: '강력한 거리두기', fx: 'wel+1 eco-2', hd: '전국 거리두기 4단계 격상', m: '감염병 유행에 강력한 거리두기로 버텼다' },
      { l: '방역과 경제 병행', fx: 'eco-1 bud-1', hd: '"일상 유지하며 방역" 정밀 방역 전환', m: '방역과 경제 사이에서 줄타기를 했다' },
      { l: '전 국민 재난지원금', fx: 'sup+2 bud-3', hd: '전 국민 1인당 50만 원 지급', m: '감염병 위기에 전 국민 재난지원금을 풀었다' }
    ] },

  // ---- 레임덕기 ----
  { id: 'crony', w: 4, cond: s => s.q >= 13 && s.h.cro >= 45, weight: s => s.f.crony_cabinet ? 8 : 4,
    t: '대통령 측근 비리 의혹', tag: '스캔들', crisis: true,
    b: '최측근 비서실장이 건설사에서 수억 원을 받았다는 녹취록이 공개됐다. 야당은 특검법을 발의했고, 여당 일부도 동조할 조짐이다.',
    ch: [
      { l: '즉시 경질하고 특검 수용', fx: 'sup-1 med+2 cro-3', hd: '비서실장 경질, 대통령 "특검 수용"', m: '측근 비리가 터지자 비서실장을 내보내고 특검을 받았다' },
      { l: '특검법 거부권 행사', fx: 'sup-2 asm-2 med-1', chain: ['impeach', 1, 1], hd: '대통령, 특검법 거부권 행사', m: '측근을 감싸며 특검법에 거부권을 행사했다' },
      { l: '대국민 사과 담화', fx: 'sup-1', chain: ['more_leaks', 1, 0.5], hd: '대통령 대국민 사과 "송구하다"', m: '측근 비리에 고개 숙여 사과했다' }
    ] },
  { id: 'succession', q: 16, t: '후계 구도와 거리두기', tag: '정치',
    b: '여당의 유력 차기 주자가 "대통령과 다른 길을 가겠다"며 공개적으로 각을 세웠다. 당내가 술렁인다.',
    ch: [
      { l: '차기 주자를 공개 지지', fx: 'asm+1 sup-1', hd: '대통령, 차기 주자에 힘 실어줘', m: '임기 말 자신을 비판한 차기 주자에게 오히려 힘을 실어줬다' },
      { l: '측근을 후계자로 키운다', fx: 'cro+2 asm-1', hd: '"대통령의 남자" 대선 출마설', m: '측근을 후계자로 키우려다 당내 분열을 불렀다' },
      { l: '정치와 거리, 국정에만 집중', fx: 'med+1 eco+1', hd: '대통령 "남은 임기 민생만"', m: '임기 말 정치 싸움에서 한발 물러나 국정에 집중했다' }
    ] },
  { id: 'retire', q: 20, t: '퇴임 후 행보', tag: '마지막',
    b: '임기 마지막 분기다. 기자들이 퇴임 후 계획을 묻는다.',
    ch: [
      { l: '고향으로 내려가 농사를 짓는다', fx: 'med+1', fl: ['r_farm'], hd: '"고향에서 평범한 시민으로"', m: '퇴임 후에는 고향으로 내려가 평범한 시민으로 돌아갔다' },
      { l: '재단을 세워 정책 연구를 잇는다', fx: 'leg+1', fl: ['r_found'], hd: '대통령 기념재단 설립 발표', m: '퇴임 후에는 재단을 세워 못다 한 정책 연구를 이어 갔다' },
      { l: '정계 원로로 남는다', fx: 'cro+1 med-1', fl: ['r_elder'], hd: '"정치는 계속" 원로 행보 예고', m: '퇴임 후에도 정계 원로로 남아 목소리를 냈다' }
    ] },

  // ---- 추가 정기 이벤트 ----
  { id: 'budget1', q: 5, t: '첫 예산안 편성', tag: '정기',
    b: '취임 후 처음 짜는 1년 예산이다. 경제부처는 "곳간이 비어 간다", 여당은 "선거 전에 돈을 풀어야 한다"고 말한다.',
    ch: [
      { l: '돈을 넉넉히 푸는 확장 예산', fx: 'eco+1 wel+1 bud-2', hd: '사상 최대 확장 예산 편성', m: '첫 예산을 사상 최대 규모로 짜며 돈을 풀었다' },
      { l: '쓰는 만큼 걷는 균형 예산', fx: 'bud+1', hd: '"수입만큼 쓴다" 균형 예산안', m: '' },
      { l: '허리띠를 졸라매는 긴축 예산', fx: 'bud+2 eco-1 wel-1', lean: 'c', hd: '긴축 예산… 복지 단체 반발', m: '첫 예산부터 허리띠를 졸라맸다' }
    ] },
  { id: 'pardon', q: 12, t: '광복절 특별사면', tag: '정기',
    b: '광복절을 앞두고 특별사면 명단을 정해야 한다. 여당은 "통합을 위해 전직 대통령도 풀어 주자"고 하고, 시민단체는 반대한다.',
    ch: [
      { l: '전직 대통령까지 포함한 대사면', fx: 'asm+1 sup-1 med-0', hd: '전직 대통령 포함 대규모 특별사면', m: '광복절에 전직 대통령까지 풀어 주는 대사면을 단행했다' },
      { l: '생계형 사범만 사면', fx: 'wel+0 sup+0', hd: '생계형 사범 위주 "서민 사면"', m: '' },
      { l: '사면하지 않는다', fx: 'leg+0 asm-0', hd: '대통령 "올해 특별사면은 없다"', m: '' }
    ] },
  { id: 'constitution', q: 14, t: '개헌 논의', tag: '정치',
    b: '5년 단임제를 4년씩 두 번 할 수 있게 바꾸자는 개헌 여론이 커졌다. 개헌하려면 국회의원 3분의 2가 찬성해야 한다.',
    ch: [
      { l: '대통령이 직접 개헌안을 낸다', fx: '', x: (s, r) => r() < s.v.asm / 120
          ? { fx: 'leg+3 asm+1', hd: '개헌안 국회 통과… 국민투표로', m: '30년 넘게 묵은 개헌을 직접 이끌어 냈다', mood: 'good' }
          : { fx: 'asm-2 sup-1', hd: '개헌안 국회 문턱 못 넘어', m: '직접 내놓은 개헌안이 국회에서 좌초됐다', mood: 'bad' } },
      { l: '국회에 논의를 맡긴다', fx: 'asm+0', ev: true, hd: '대통령 "개헌은 국회가 주도해야"', m: '' },
      { l: '임기 중 개헌은 하지 않는다', fx: 'med+0', hd: '"내 임기와 개헌은 무관해야" 선 그어', m: '' }
    ] },
  { id: 'election_law', q: 17, t: '대선 개입 논란', tag: '정치',
    b: '대통령이 행사장에서 한 "다음 정부도 이 정책을 이어 가야 한다"는 말이 선거 개입이라는 지적을 받았다.',
    ch: [
      { l: '오해를 부른 데 사과한다', fx: 'med+1 sup-0', hd: '대통령 "선거 중립 지키겠다"', m: '' },
      { l: '정책 이야기일 뿐이라고 반박', fx: 'med-1 sup+0', lean: null, hd: '대통령실 "정책 연속성 강조한 것"', m: '' },
      { l: '측근을 시켜 대신 해명', fx: 'cro+1 med-1', ev: true, hd: '비서실장 "대통령 뜻 왜곡됐다"', m: '' }
    ] },
  { id: 'final_pardon', q: 19, t: '측근의 사면 요청', tag: '정치',
    b: '임기를 반년 남기고, 비리로 수감된 옛 측근이 사면을 요청하는 편지를 보내왔다. 퇴임 전 마지막 사면 기회다.',
    ch: [
      { l: '조용히 사면한다', fx: 'cro+2 sup-2 med-1', pen: 3, fl: ['crony_pardon'], hd: '임기 말 "측근 사면" 논란', m: '임기 말 옛 측근을 사면해 "제 식구 감싸기"라는 비판을 받았다' },
      { l: '거절한다', fx: 'leg+1 med+1', hd: '대통령, 측근 사면 요청 거절', m: '퇴임을 앞두고 옛 측근의 사면 요청을 끝내 거절했다' }
    ] },

  { id: 'chaebol', w: 2, t: '재벌 총수 사면 요구', tag: '경제',
    b: '횡령으로 실형을 받은 대기업 회장을 풀어 달라고 경제단체들이 요구한다. "투자 결정이 멈췄다"는 이유다.',
    ch: [
      { l: '경제를 위해 사면한다', fx: 'eco+1 sup-1', lean: 'c', hd: '대기업 회장 경제인 특별사면', m: '경제를 이유로 횡령한 재벌 총수를 풀어 줬다' },
      { l: '법 앞에 예외는 없다', fx: 'eco-0 leg+1 sup+0', lean: 'p', hd: '대통령 "재벌 사면 없다"', m: '재벌 총수의 사면 요구를 단호히 거절했다' },
      { l: '가석방으로 절충', fx: 'eco+0', hd: '대기업 회장 가석방… "꼼수" 비판도', m: '' }
    ] },
  { id: 'ai_jobs', w: 2, t: 'AI 확산과 사무직 감원', tag: '일자리',
    b: '대기업들이 AI 도입으로 사무직을 1만 명 넘게 줄이겠다고 발표했다. 청년들은 "일자리 사다리가 사라진다"고 말한다.',
    ch: [
      { l: '기본소득 실험 시작', fx: 'wel+2 bud-2', lean: 'p', hd: '청년 기본소득 시범 사업 착수', m: 'AI 실업에 대비해 기본소득 실험을 시작했다' },
      { l: '전 국민 AI 재교육 바우처', fx: 'bud-1 eco+1 leg+1', hd: '"누구나 AI 배운다" 재교육 바우처', m: '전 국민 AI 재교육으로 기술 변화에 대비했다' },
      { l: '기업 자율에 맡긴다', fx: 'eco+1 wel-1', lean: 'c', hd: '정부 "AI 혁신 막지 않겠다"', m: '' }
    ] },
  { id: 'nominee', w: 2, t: '장관 후보자 자녀 학교폭력 의혹', tag: '인사',
    b: '새 장관 후보자의 자녀가 학창 시절 학교폭력 가해자였다는 보도가 나왔다. 피해자 부모가 인터뷰에 나섰다.',
    ch: [
      { l: '지명을 철회한다', fx: 'med+1 asm+1 cro-1', hd: '장관 후보자 지명 철회', m: '' },
      { l: '그대로 임명한다', fx: 'sup-2 asm-1 cro+1', hd: '청문 보고서 없이 장관 임명 강행', m: '학교폭력 의혹이 불거진 장관 후보자를 끝내 임명했다' },
      { l: '청문회 결과를 보고 정한다', fx: 'sup-0', ev: true, hd: '대통령실 "청문회 지켜보겠다"', m: '' }
    ] },
  { id: 'olympics', w: 1, t: '올림픽 유치 도전', tag: '국제',
    b: '서경시가 하계 올림픽 유치에 도전하겠다며 정부 지원을 요청했다. 유치비만 수천억 원이 든다.',
    ch: [
      { l: '국가 차원에서 밀어준다', fx: 'bud-1', x: (s, r) => r() < 0.4
          ? { fx: 'sup+2 leg+1 bud-1', hd: '서경, 올림픽 유치 성공!', m: '서경 올림픽 유치를 이끌어 냈다', mood: 'good' }
          : { fx: 'sup-1 bud-1', hd: '올림픽 유치 실패… 예산 낭비 논란', m: '' } },
      { l: '돈이 더 급한 데가 많다', fx: 'bud+0 sup-0', hd: '정부 "올림픽 유치 지원 어렵다"', m: '' }
    ] },
  { id: 'typhoon', w: 2, t: '초대형 태풍 상륙', tag: '재난', crisis: true,
    b: '초대형 태풍이 남해안을 덮쳐 사상자가 40명을 넘었다. 마침 대통령은 다음 주 해외 순방이 잡혀 있다.',
    ch: [
      { l: '특별재난지역 선포와 긴급 지원', fx: 'bud-1 wel+1 sup+1', hd: '남해안 특별재난지역 선포', m: '태풍 피해 지역에 발 빠르게 긴급 지원을 했다' },
      { l: '순방을 미루고 현장으로', fx: 'sup+1 sec-0', hd: '대통령, 순방 연기하고 피해 현장 방문', m: '' },
      { l: '순방은 예정대로 간다', fx: 'sup-2 sec+1', hd: '"국민은 물에 잠겼는데" 순방 강행 논란', m: '태풍 피해 와중에 해외 순방을 강행해 비판을 샀다' }
    ] },
  { id: 'nuclear', w: 2, t: '원자력 발전 정책', tag: '에너지',
    b: '전기 요금은 오르고 탄소 배출은 줄여야 한다. 원자력 발전소를 더 지을지 결정해야 한다.',
    ch: [
      { l: '신규 원전을 짓는다', fx: 'eco+1 bud-1', lean: 'c', hd: '신규 원전 4기 건설 발표', m: '원자력 발전소를 새로 짓기로 했다' },
      { l: '원전을 단계적으로 줄인다', fx: 'eco-1 leg+1', lean: 'p', hd: '"원전 대신 재생에너지" 단계적 축소', m: '원자력 발전을 단계적으로 줄이고 재생에너지로 방향을 틀었다' },
      { l: '지금 수준을 유지한다', fx: '', ev: true, hd: '정부 "원전 정책 현행 유지"', m: '' }
    ] },
  { id: 'fakenews', w: 1, t: '가짜뉴스 규제법', tag: '언론',
    b: '선거를 앞두고 AI로 만든 가짜 영상이 퍼지고 있다. 여당은 강력한 처벌법을, 언론 단체는 "표현의 자유 침해"를 말한다.',
    ch: [
      { l: '강력한 처벌법 추진', fx: 'med-2 sec+0', hd: '가짜뉴스 징벌적 손해배상법 추진', m: '가짜뉴스 처벌법을 밀어붙여 언론과 부딪쳤다' },
      { l: '플랫폼에 삭제 책임을 지운다', fx: 'med+0 eco-0', hd: '"플랫폼이 걸러라" 책임 강화', m: '' },
      { l: '언론 자율에 맡긴다', fx: 'med+1', hd: '정부 "규제보다 자율"', m: '' }
    ] },
  { id: 'service', w: 2, t: '군 복무 제도 개편', tag: '국방',
    b: '병력 자원이 해마다 줄고 있다. 청년들은 복무 기간 단축을, 군은 병력 유지를 요구한다.',
    ch: [
      { l: '모병제로 단계 전환', fx: 'sup+1 sec-1 bud-2 leg+1', hd: '"2035년 모병제 전환" 로드맵', m: '징병제를 모병제로 바꾸는 길을 열었다' },
      { l: '복무 기간을 단축한다', fx: 'sup+1 sec-1', hd: '군 복무 2개월 단축', m: '' },
      { l: '지금 제도를 유지한다', fx: 'sec+0 sup-0', hd: '정부 "병력 유지가 우선"', m: '' }
    ] },
  { id: 'rice', w: 2, t: '쌀값 폭락과 농민 시위', tag: '농업',
    b: '쌀값이 1년 새 25% 떨어졌다. 농민들이 트랙터를 몰고 서경으로 올라오고 있다.',
    ch: [
      { l: '남는 쌀을 정부가 모두 사들인다', fx: 'bud-2 wel+1', hd: '정부, 초과 생산 쌀 전량 매입', m: '' },
      { l: '다른 작물 전환을 지원한다', fx: 'bud-1 leg+1', hd: '논에 다른 작물 심으면 지원금', m: '' },
      { l: '시장 가격에 맡긴다', fx: 'sup-1 eco+0', hd: '정부 "쌀값 개입 없다"… 농민 분노', m: '' }
    ] },
  { id: 'utility', w: 2, t: '전기·가스 요금 인상 압박', tag: '물가',
    b: '국제 에너지 값이 뛰면서 한율전력의 적자가 30조 원을 넘었다. 요금을 올리지 않으면 나랏돈으로 메워야 한다.',
    ch: [
      { l: '요금을 올린다', fx: 'bud+2 sup-2 wel-1', hd: '전기·가스 요금 15% 인상', m: '욕을 먹으면서도 전기·가스 요금을 현실화했다' },
      { l: '요금을 동결한다', fx: 'sup+1 bud-2', hd: '정부 "서민 위해 요금 동결"', m: '' },
      { l: '올리되 취약계층만 지원한다', fx: 'bud+1 sup-1', hd: '요금 인상… 저소득층에는 바우처', m: '' }
    ] },
  { id: 'idol', w: 1, t: '아이돌 병역 특례 논란', tag: '문화',
    b: '세계 차트 1위를 한 아이돌 그룹 멤버들의 입대가 다가왔다. "국위 선양을 했으니 예외를 두자"는 목소리와 "공정"을 말하는 목소리가 맞선다.',
    ch: [
      { l: '특례를 인정한다', fx: 'sup+0 eco+0 sec-0', hd: '대중문화인 병역 특례 신설', m: '' },
      { l: '예외 없이 입대한다', fx: 'leg+0 sup+0', hd: '정부 "병역에 예외 없다"', m: '' },
      { l: '군 홍보 대체복무로 절충', fx: 'sup+0', hd: '군 홍보대사 대체복무안 검토', m: '' }
    ] },
  { id: 'cyber', w: 2, t: '금융망 해킹 공격', tag: '안보', crisis: true,
    b: '은행 전산망이 해킹으로 하루 동안 멈췄다. 정보기관은 북율의 소행으로 보고 있다.',
    ch: [
      { l: '사이버 보복 작전 승인', fx: 'sec+1', x: (s, r) => r() < 0.6 ? null : { fx: 'sec-1 eco-1', hd: '보복 작전 후 2차 해킹… 증시 출렁', m: '' }, hd: '군 사이버사령부, 보복 작전 개시', m: '' },
      { l: '사이버 방어 예산을 늘린다', fx: 'bud-1 sec+1', hd: '사이버 보안 예산 두 배로', m: '' },
      { l: '조사 결과를 기다린다', fx: 'sup-1 eco-0', ev: true, hd: '정부 "조사 결과 나오면 발표"', m: '' }
    ] },
  { id: 'refugee', w: 1, t: '난민선 도착', tag: '사회',
    b: '내전을 피해 온 난민 300여 명을 태운 배가 남해의 섬에 닿았다. 섬 주민들은 불안해하고, 국제사회는 지켜보고 있다.',
    ch: [
      { l: '난민 심사를 거쳐 받아들인다', fx: 'sec+1 sup-1 leg+1', lean: 'p', hd: '난민 300명 인도적 체류 허가', m: '난민선을 받아들여 국제사회의 박수를 받았다' },
      { l: '입국을 거부한다', fx: 'sup+1 sec-1', lean: 'c', hd: '정부 난민선 입국 불허', m: '' },
      { l: '제3국 이송을 협상한다', fx: 'sec+0 bud-0', hd: '난민 제3국 이송 협상 착수', m: '' }
    ] },
  { id: 'property_tax', w: 2, t: '종합부동산세 논쟁', tag: '세금',
    b: '집을 여러 채 가진 사람에게 매기는 종합부동산세를 두고 "세금 폭탄"과 "부자 감세" 공방이 붙었다.',
    ch: [
      { l: '세금을 강화한다', fx: 'bud+1 wel+0', lean: 'p', hd: '다주택자 종부세 강화', m: '' },
      { l: '세금을 없앤다', fx: 'eco+0 bud-1', lean: 'c', hd: '종합부동산세 폐지 추진', m: '종합부동산세 폐지를 밀어붙였다' },
      { l: '지금대로 둔다', fx: '', ev: true, hd: '정부 "종부세 현행 유지"', m: '' }
    ] },
  { id: 'lawsuit', w: 1, cond: s => s.h.med < 55, t: '대통령 비판 보도와 고소', tag: '언론',
    b: '한 신문이 대통령 가족의 부동산 투기 의혹을 보도했다. 대통령실 참모들은 명예훼손으로 고소하자고 한다.',
    ch: [
      { l: '고소하지 않고 해명한다', fx: 'med+2', hd: '대통령실 "자료로 해명하겠다"', m: '' },
      { l: '고소한다', fx: 'med-2 cro+1', hd: '대통령실, 언론사 명예훼손 고소', m: '비판 보도를 한 언론사를 고소해 언론 탄압 논란을 불렀다' },
      { l: '대변인 반박으로 끝낸다', fx: 'med-0', ev: true, hd: '대변인 "사실무근"', m: '' }
    ] },
  { id: 'elderly', w: 2, t: '노인 빈곤율 1위', tag: '복지',
    b: '노인 10명 중 4명이 가난하다는 국제 통계가 나왔다. 선진국 가운데 가장 높다.',
    ch: [
      { l: '기초연금을 올린다', fx: 'wel+2 bud-2', hd: '기초연금 월 40만 원으로 인상', m: '기초연금을 올려 노인 빈곤 해결에 나섰다' },
      { l: '노인 일자리를 늘린다', fx: 'wel+1 bud-1', hd: '노인 일자리 20만 개 확대', m: '' },
      { l: '연금 개혁과 함께 논의한다', fx: 'sup-0', ev: true, hd: '정부 "연금 개혁과 함께 검토"', m: '' }
    ] },
  { id: 'grocery', w: 2, t: '장바구니 물가 급등', tag: '물가',
    b: '사과 한 개에 만 원, 배추 한 포기에 2만 원이다. 마트에 간 시민들이 한숨을 쉰다.',
    ch: [
      { l: '할인 쿠폰을 푼다', fx: 'wel+1 bud-1', hd: '농산물 할인 쿠폰 1조 투입', m: '' },
      { l: '수입을 늘린다', fx: 'wel+1 sup-0', hd: '과일·채소 긴급 수입… 농민 반발', m: '' },
      { l: '시장에 개입하지 않는다', fx: 'sup-1 eco+0', hd: '정부 "곧 안정될 것"', m: '' }
    ] },
  { id: 'rocket', w: 1, t: '국산 우주 발사체 발사', tag: '과학',
    b: '한율이 독자 개발한 우주 발사체가 발사대에 섰다. 성공하면 세계 일곱 번째 우주 강국이 된다.',
    ch: [
      { l: '생중계로 직접 지켜본다', fx: '', x: (s, r) => r() < 0.65
          ? { fx: 'sup+2 sec+1 leg+1', hd: '국산 발사체 궤도 진입 성공!', m: '국산 우주 발사체 발사 성공을 지켜봤다', mood: 'good' }
          : { fx: 'sup-1', hd: '발사체 2단 분리 실패… 대통령 "다시 도전"', m: '' } },
      { l: '조용히 결과만 보고받는다', fx: '', x: (s, r) => r() < 0.65 ? { fx: 'sup+0 sec+1', hd: '국산 발사체 발사 성공', m: '' } : { fx: '', hd: '발사체 발사 실패', m: '' } }
    ] },
  { id: 'teachers', w: 1, t: '교권 침해와 교사 집회', tag: '교육',
    b: '학부모의 악성 민원에 시달리던 교사가 세상을 떠났다. 교사 수만 명이 주말마다 거리로 나오고 있다.',
    ch: [
      { l: '교권 보호법을 서둘러 만든다', fx: 'wel+1 asm+0 leg+0', hd: '교권 보호 4법 국회 통과', m: '' },
      { l: '학생 인권도 함께 따진다', fx: 'asm-0 sup-0', hd: '"학생 인권과 균형" 신중론', m: '' },
      { l: '교육청에 맡긴다', fx: 'sup-1', ev: true, hd: '교육부 "시도 교육청이 대책 마련"', m: '' }
    ] },

  // ---- 연쇄 이벤트 (무작위 풀 제외) ----
  { id: 'factcheck', t: '팩트체크 기사', tag: '언론', b: '"일자리 12만 개 중 9만 개가 노인 단기 일자리"라는 팩트체크 기사가 나왔다.',
    ch: [
      { l: '통계의 한계를 인정한다', fx: 'med+1 sup-1', hd: '청와대 "통계 해석 부족했다"', m: '' },
      { l: '가짜뉴스라고 반박한다', fx: 'med-2', hd: '대통령실 "악의적 왜곡 보도"', m: '불리한 보도를 가짜뉴스로 몰아 언론과 각을 세웠다' }
    ] },
  { id: 'closures', t: '자영업 폐업 증가', tag: '민생', b: '최저임금 인상 뒤 소상공인 폐업이 지난해보다 18% 늘었다는 통계가 나왔다.',
    ch: [
      { l: '소상공인 지원금 지급', fx: 'bud-1 wel+1', hd: '소상공인 일자리안정자금 확대', m: '' },
      { l: '시장이 바뀌는 과정으로 본다', fx: 'sup-1 eco+1', ev: true, hd: '정부 "일시적 진통"', m: '' }
    ] },
  { id: 'prosecutor_quit', t: '검찰총장 사퇴', tag: '사법', b: '수사권 분리에 반발한 검찰총장이 사표를 던지고 "민주주의의 위기"라고 말했다. 후임을 정해야 한다.',
    ch: [
      { l: '개혁 성향 후임 임명', fx: 'leg+1 asm-1 cro+1', hd: '개혁파 검찰총장 임명', m: '' },
      { l: '중립 인사 임명', fx: 'asm+1 med+1', hd: '중립 성향 검찰총장 지명', m: '' }
    ] },
  { id: 'housing_freeze', t: '부동산 거래 절벽', tag: '부동산', b: '대출 규제 이후 아파트 거래량이 반 토막 났다. 건설사들이 비명을 지른다.',
    ch: [
      { l: '규제 일부 완화', fx: 'eco+1 wel-1', hd: '대출 규제 6개월 만에 일부 완화', m: '' },
      { l: '규제 유지', fx: 'eco-1 leg+1', hd: '정부 "집값 안정이 먼저"', m: '대출 규제를 끝까지 유지해 집값을 붙잡았다' }
    ] },
  { id: 'supply_check', t: '신도시 착공 지연', tag: '부동산', b: '약속한 신도시 30만 호 중 착공한 곳은 10%에 그쳤다. 토지 보상이 발목을 잡았다.',
    ch: [
      { l: '예산을 더 투입해 속도를 낸다', fx: 'bud-2 wel+1', hd: '신도시 보상 예산 2조 추가', m: '' },
      { l: '일정 연기를 솔직히 발표', fx: 'sup-1 med+1', hd: '신도시 입주 3년 연기', m: '' }
    ] },
  { id: 'immigrant', t: '이민자 논란', tag: '사회', b: '이민자 밀집 지역에서 주민 갈등이 커지며 "이민 정책 재검토"를 요구하는 집회가 열렸다.',
    ch: [
      { l: '사회통합 프로그램 확대', fx: 'bud-1 leg+1', hd: '이민자 사회통합 예산 두 배로', m: '' },
      { l: '이민 속도 조절', fx: 'sup+1 eco-1', hd: '연간 이민 규모 절반으로', m: '' }
    ] },
  { id: 'med_gap', t: '의료 공백 장기화', tag: '의료', crisis: true, b: '전공의 이탈 넉 달째, 응급실을 찾아 헤매다 숨지는 사례가 잇따른다.',
    ch: [
      { l: '끝까지 원칙 고수', fx: 'wel-2 sup-1 leg+1', hd: '정부 "개혁 후퇴 없다"', m: '의료 공백이 길어져도 끝내 물러서지 않았다' },
      { l: '의정 협의체 구성', fx: 'wel+1 asm+1', hd: '의정 협의체 출범… 전공의 일부 복귀', m: '' }
    ] },
  { id: 'border_clash', t: '접경 지역 포격', tag: '안보', crisis: true, b: '연합훈련에 반발한 북율이 접경 섬에 포탄을 쐈다. 군은 대응 사격 승인을 기다린다.',
    ch: [
      { l: '원점 타격 승인', fx: 'sec+1 sup+1', x: (s, r) => r() < 0.75 ? null : { fx: 'sec-2 eco-2', hd: '교전 확대… 금융시장 출렁', m: '접경 교전이 확대되며 한때 전쟁 위기까지 갔다' }, hd: '군, 도발 원점 정밀 타격', m: '' },
      { l: '확전 자제, 외교 채널 가동', fx: 'sec-1 eco+1', hd: '정부 "확전 원치 않아"', m: '' }
    ] },
  { id: 'summit', t: '남북정상회담 제안', tag: '안보', b: '특사를 받은 북율이 정상회담을 역제안했다. 성사되면 역사적 장면이지만, 빈손으로 끝날 위험도 있다.',
    ch: [
      { l: '전격 수락', fx: '', x: (s, r) => r() < 0.35 + (s.v.sec + s.v.asm) / 400
          ? { fx: 'sec+2 sup+2 leg+3', hd: '남북 정상, 판문점에서 손잡다', m: '남북정상회담을 성사시켜 한반도 긴장 완화의 물꼬를 텄다', mood: 'good' }
          : { fx: 'sup-1 sec-1', hd: '남북회담 빈손 종료… "보여주기" 비판', m: '야심 차게 남북정상회담에 나섰지만 빈손으로 돌아왔다' } },
      { l: '비핵화 조건을 건다', fx: 'sec+1', hd: '"비핵화 진전이 먼저" 조건부 수용', m: '' }
    ] },
  { id: 'island_export', t: '열도국 수출 규제', tag: '통상', crisis: true, b: '배상 판결 집행에 맞서 열도국이 반도체 핵심 부품 수출을 규제했다.',
    ch: [
      { l: '맞대응 + 국산화', fx: 'sup+1 bud-1 eco-1', hd: '"다시는 지지 않는다" 국산화 선언', m: '열도국의 보복 규제에 맞대응하며 부품 국산화에 나섰다' },
      { l: '외교적 해결 모색', fx: 'sec+1 sup-1', hd: '열도국에 고위급 협의 제안', m: '' }
    ] },
  { id: 'renegotiate', t: '방위비 재협상', tag: '외교', b: '방위비 협상 1년, 대서양연방이 최종안을 내밀었다. 3배 인상이다.',
    ch: [
      { l: '최종안 수용', fx: 'sec+1 bud-1', hd: '방위비 3배 인상 합의', m: '' },
      { l: '결렬 감수', fx: 'sec-2 sup+1', hd: '방위비 협상 결렬… 주둔군 일부 감축', m: '방위비 협상 결렬을 감수하며 버텼다' }
    ] },
  { id: 'strike_recur', t: '물류 대란', tag: '노동', crisis: true, b: '파업 3주째, 시멘트와 연료 공급이 끊기기 시작했다. 더는 미룰 수 없다.',
    ch: [
      { l: '업무개시명령', fx: 'eco+1 wel-1', hd: '뒤늦은 업무개시명령', m: '' },
      { l: '노조 요구 전격 수용', fx: 'wel+1 eco-1', hd: '정부, 화물연대 요구 수용', m: '' }
    ] },
  { id: 'more_leaks', t: '추가 폭로', tag: '스캔들', crisis: true, b: '사과 담화 이튿날, 대통령 가족 계좌로 돈이 흘러갔다는 추가 녹취가 나왔다.',
    ch: [
      { l: '특검 수용', fx: 'sup-2 med+1 cro-2', hd: '대통령 "특검 받겠다"', m: '' },
      { l: '정치 공작이라며 버틴다', fx: 'sup-2 med-2', chain: ['impeach', 1, 1], hd: '대통령실 "명백한 정치 공작"', m: '추가 폭로를 정치 공작으로 몰며 버텼다' }
    ] },
  { id: 'impeach', t: '탄핵소추안 표결', tag: '탄핵', crisis: true, b: '야당이 대통령 탄핵소추안을 발의했다. 여당에서 이탈표가 얼마나 나오느냐가 관건이다.',
    ch: [
      { l: '정면 돌파, 대국민 담화', fx: '', x: (s, r) => impeach(s, r, 0) },
      { l: '여당 의원 일일이 설득', fx: 'cro+1', x: (s, r) => impeach(s, r, 0.12) }
    ] }
];
const EV = Object.fromEntries(EVENTS.map(e => [e.id, e]));

function midterm(s, r, bonus) {
  const score = s.v.sup + bonus + (r() * 16 - 8);
  s.f.midterm_done = true;
  if (score >= 48) { s.mid = 'win'; return { fx: 'asm+3 sup+1', hd: '여당 과반 압승… 국정 동력 확보', m: '중간선거에서 압승해 국정 동력을 얻었다', mood: 'good' }; }
  if (score >= 36) { s.mid = 'tie'; return { fx: 'asm+1', hd: '중간선거 여야 박빙… 현상 유지', m: '중간선거에서는 본전을 지켰다' }; }
  s.mid = 'lose'; return { fx: 'asm-3 sup-1', hd: '여당 참패… "정권 심판" 민심', m: '중간선거에서 참패하며 야당이 다수인 국회에 갇혔다', mood: 'bad' };
}
function impeach(s, r, bonus) {
  const pass = 0.25 + (50 - s.v.sup) / 100 + (50 - s.v.asm) / 120 - bonus;
  if (r() < pass) {
    s.over = 'impeached';
    return { fx: 'sup-1', pen: 0, hd: '탄핵소추안 가결… 대통령 직무 정지', m: '탄핵소추안이 가결되며 임기를 채우지 못하고 물러났다', mood: 'bad' };
  }
  return { fx: 'sup+1 asm-1', hd: '탄핵소추안 부결… 기사회생', m: '탄핵소추안이 부결되며 가까스로 살아남았다', mood: 'good' };
}

// ===== 상시 정책 =====
// bill: 국회 표결 필요(국회 관계 지표로 가결 확률 결정), cd: 재사용 대기(주)
const POLICIES = [
  { id: 'cash', l: '민생지원금 지급', d: '전 국민 1인당 25만 원', fx: 'wel+1 sup+1 bud-2', bill: true, cd: 39, hd: '민생지원금 지급안' },
  { id: 'welfare', l: '복지 확대', d: '기초연금·아동수당 인상', fx: 'wel+2 bud-2 leg+0', bill: true, cd: 52, lean: 'p', hd: '복지 확대법' },
  { id: 'corp_up', l: '법인세 인상', d: '대기업 최고세율 +3%p', fx: 'bud+2 eco-1', bill: true, cd: 52, lean: 'p', hd: '법인세 인상안' },
  { id: 'corp_down', l: '법인세 인하', d: '투자 촉진 감세', fx: 'eco+1 bud-2', bill: true, cd: 52, lean: 'c', hd: '법인세 인하안' },
  { id: 'dereg', l: '규제 풀기', d: '새 산업을 막는 규제 정리', fx: 'eco+1 wel-0', bill: true, cd: 39, lean: 'c', hd: '규제 완화법' },
  { id: 'supp', l: '추가 예산 편성', d: '경기를 살릴 돈 더 풀기', fx: 'eco+1 wel+0 bud-2', bill: true, cd: 39, hd: '추가 예산안' },
  { id: 'austerity', l: '나라 지출 줄이기', d: '나라 곳간 채우기', fx: 'bud+2 wel-1 sup-0', bill: true, cd: 39, hd: '지출 절감안' },
  { id: 'defense', l: '국방비 증액', d: '첨단 전력 확충', fx: 'sec+2 bud-1', bill: true, cd: 52, hd: '국방비 증액안' },
  { id: 'summit_opp', l: '야당 대표와 회담', d: '마주 앉아 담판을 짓는다', fx: 'asm+1', bill: false, cd: 26, hd: '야당 대표와 회담' },
  { id: 'press', l: '대국민 기자회견', d: '각본 없이 질문을 받는다', fx: 'med+1 sup+0', bill: false, cd: 26, hd: '대국민 기자회견' },
  { id: 'tour', l: '정상 외교 순방', d: '동맹국과 이웃 정상 연쇄 회담', fx: 'sec+1 bud-0', bill: false, cd: 26, hd: '정상 외교 순방' },
  { id: 'reshuffle', l: '장관 교체', d: '분위기를 바꾸는 인사', fx: 'cro-1 sup+0 asm+0', bill: false, cd: 52, hd: '장관 교체' }
];
const PO = Object.fromEntries(POLICIES.map(p => [p.id, p]));
function passChance(s) { return Math.max(0.08, Math.min(0.92, 0.08 + s.v.asm * 0.0095)); }

// ===== 사소한 사건 (플레이어가 고를 수 없음) =====
const MINOR = [
  ['대학 시절부터 장학금을 몰래 기부해 온 사실이 뒤늦게 알려졌다.', 'sup+0 med+0'],
  ['방송 토론에서 상대 패널에게 먼저 물을 따라 주는 장면이 화제가 됐다.', 'sup+0'],
  ['전통시장에서 어묵을 사 먹는 사진이 SNS에서 퍼졌다.', 'sup+0'],
  ['대통령실 반려견과 산책하는 영상이 조회수 300만을 넘겼다.', 'sup+0 med+0'],
  ['국가대표 축구팀이 월드컵 8강에 올랐다. 나라 분위기가 들떴다.', 'sup+0'],
  ['옛 이웃이 "늘 먼저 인사하던 사람"이라고 인터뷰했다.', 'sup+0'],
  ['수출이 석 달 연속 늘었다는 통계가 나왔다.', 'eco+0'],
  ['한율 영화가 국제영화제 최고상을 받았다.', 'sup+0 sec+0'],
  ['휴가 중 동네 목욕탕에 다녀간 사실이 알려져 소탈하다는 평을 들었다.', 'sup+0'],
  ['재난 현장 자원봉사자에게 손편지를 보낸 사실이 공개됐다.', 'med+0 sup+0'],
  ['국제 신용평가사가 한율의 신용등급을 유지했다.', 'eco+0 bud+0'],
  ['유가가 안정되며 물가 상승률이 한풀 꺾였다.', 'wel+0'],
  ['주가지수가 사상 최고치를 찍었다.', 'eco+0 sup+0'],
  ['한파 속 노숙인 쉼터를 예고 없이 찾았다.', 'wel+0 sup+0'],
  ['출근길 시민에게 먼저 우산을 씌워 준 사진이 퍼졌다.', 'sup+0'],
  ['여야 의원 축구 대회에서 야당 대표와 어깨동무한 사진이 실렸다.', 'asm+0'],
  ['20년 전 칼럼의 부적절한 표현이 발굴됐다.', 'sup-0 med-0'],
  ['외국 정상과 악수하며 딴 곳을 보는 사진이 조롱거리가 됐다.', 'sup-0'],
  ['행사장에서 직원에게 우산을 받쳐 들게 한 장면이 논란이 됐다.', 'sup-0 med-0'],
  ['대통령 가족의 해외 순방 동행이 구설에 올랐다.', 'sup-0 cro+0'],
  ['연설에서 통계 숫자를 잘못 읽어 "받아쓰기 대통령" 소리를 들었다.', 'med-0'],
  ['고향 동창이 공기업 임원이 됐다는 보도가 나왔다.', 'cro+0 sup-0'],
  ['미세먼지가 2주째 "매우 나쁨"이다. 정부 탓이라는 여론이 인다.', 'sup-0 wel-0'],
  ['환율이 급등해 수입 물가가 올랐다.', 'eco-0 wel-0'],
  ['폭우로 남부 지역 농경지가 잠겼다.', 'wel-0 bud-0'],
  ['국제 유가가 치솟았다.', 'eco-0'],
  ['여당 의원의 막말이 대통령 지지율까지 끌어내렸다.', 'sup-0 asm-0'],
  ['국무회의 도중 조는 듯한 사진이 퍼졌다.', 'sup-0'],
  ['국회 시정연설에 야당 의원들이 집단 불참했다.', 'asm-0'],
  ['외신이 한율의 언론 자유 지수 하락을 보도했다.', 'med-0'],
  ['비서관이 SNS에 올린 경솔한 글이 논란이 됐다.', 'cro+0 sup-0'],
  ['무역 흑자 폭이 크게 줄었다.', 'eco-0'],
  ['대통령 단골 국밥집에 손님이 몰리고 있다.', 'sup+0'],
  ['기자회견에서 아이의 질문에 무릎을 꿇고 눈을 맞춘 장면이 화제가 됐다.', 'sup+0 med+0'],
  ['대학 시절 시위 전력을 두고 보수 유튜버들이 공격했다.', 'sup-0'],
  ['외국 방송 인터뷰에서 영어 발음이 화제가 됐다. 반응은 반반이다.', 'med+0']
];

// ===== 장면 (이미지 자리) =====
// 나중에 이미지를 넣을 때 img에 data: URL이나 파일 경로를 채우면 된다
const SCENES = [
  { k: 'impeached', when: s => s.over === 'impeached', t: '헌법재판소 앞에 몰려든 취재진', img: '' },
  { k: 'budget-ruin', when: s => s.v.bud < 25, t: '정당 앞 쓰레기와 낙엽이 뒹굴거리는 이미지', img: '' },
  { k: 'protest', when: s => s.v.sup < 30, t: '정당 앞 시위하는 국민들', img: '' },
  { k: 'tension', when: s => s.v.sec < 25, t: '접경 지역에 배치된 장갑차와 긴장한 병사들', img: '' },
  { k: 'recession', when: s => s.v.eco < 25, t: '셔터가 내려진 텅 빈 상점가', img: '' },
  { k: 'gridlock', when: s => s.v.asm < 20, t: '야당 의원들이 퇴장한 텅 빈 국회 본회의장', img: '' },
  { k: 'cheer', when: s => s.v.sup >= 65, t: '대통령실 앞에서 손을 흔드는 시민들', img: '' },
  { k: 'calm', when: () => true, t: '맑은 날의 대통령실 전경', img: '' }
];
function scene(s) { return SCENES.find(x => x.when(s)); }

// ===== 상태 =====
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const clamp = x => Math.max(0, Math.min(100, Math.round(x)));
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];

const PEOPLE = ['강도윤', '서하린', '문태준', '윤채원', '백승호', '임가온', '조현서', '하예준', '남궁린', '오세빈', '권다온', '차민혁', '송이현', '노경민'];
function newGame(seed) {
  const r = mulberry(seed);
  const sc = SCENARIOS[Math.floor(r() * SCENARIOS.length)];
  const lean = r() < 0.5 ? 'c' : 'p';
  const minority = r() < 0.6;
  const v = { sup: ri(r, 42, 64), eco: ri(r, 45, 58), wel: ri(r, 44, 56), sec: ri(r, 46, 58), asm: minority ? ri(r, 26, 36) : ri(r, 56, 66), bud: ri(r, 48, 62) };
  const h = { med: 50, cro: 30, leg: 30 };
  for (const [k, d] of Object.entries(sc.fx)) { if (k in v) v[k] = clamp(v[k] + d); else h[k] = clamp(h[k] + d); }
  const ppl = PEOPLE.slice().sort(() => r() - 0.5);
  return {
    seed, rs: seed, name: '', party: '', opp: lean === 'c' ? pick(r, ['민주개혁당', '정의미래당', '함께사는당']) : pick(r, ['국민보수당', '자유한율당', '바른미래연합']),
    sc: SCENARIOS.indexOf(sc), lean, minority,
    prof: {
      age: ri(r, 51, 67), home: pick(r, ['남령도 해원시', '서해도 갈매군', '동원도 산내면', '중부도 청강시', '서경특별시']),
      job: pick(r, ['인권 변호사', '경제학 교수', '도지사', '예비역 장성', '노동운동가', '벤처 기업인', '검사', '방송 기자']),
      edu: pick(r, ['한율대 법학과', '서경대 경제학과', '국립해원대 행정학과', '방송통신대 졸업', '육군사관학교']),
      trait: pick(r, ['원칙주의자', '소탈한 성격', '승부사 기질', '신중한 협상가', '말이 앞서는 편'])
    },
    staff: { pm: ppl[0], chief: ppl[1], rulingLead: ppl[2], oppLead: ppl[3] },
    v, h, v0: { ...v }, f: {}, q: 0, week: 0, used: [], queue: [], log: [], hist: [], crisis: [], evasive: 0, decisions: 0,
    pen: 0, low: 0, over: null, mid: null, cur: null, pends: [], focus: 'eco', tone: null, phase: 'inaug',
    feed: [], bills: [], cd: {}, minorUsed: []
  };
}
// 상태 안에 난수 상태를 보관해 새로고침 후에도 이어지게 한다
function rng(s) { const r = mulberry(s.rs); return () => { const x = r(); s.rs = (s.rs + 0x6D2B79F5) | 0; return x; }; }

function applyFx(s, r, str) {
  const d = {};
  for (const { k, s: sg, lv } of parseFx(str)) {
    const [a, b] = LV[lv];
    const n = sg * ri(r, a, b);
    const tgt = k in s.v ? s.v : s.h;
    const old = tgt[k]; tgt[k] = clamp(old + n);
    if (tgt[k] !== old) d[k] = (d[k] || 0) + tgt[k] - old;
  }
  return d;
}
function feed(s, kind, t, sub, d) {
  s.feed.unshift({ w: s.week, kind, t, sub: sub || '', d: d || {} });
  if (s.feed.length > 160) s.feed.length = 160;
}

function begin(s, name, party, tone) {
  const r = rng(s);
  s.name = name; s.party = party; s.tone = tone;
  applyFx(s, r, TONES[tone].fx);
  s.v0 = { ...s.v };
  s.phase = 'run';
  feed(s, 'sys', `제${20 + (s.no || 1)}대 대통령 취임`, `${party} 소속 · ${TONES[tone].l}의 취임사 · 지지율 ${s.v.sup}%`);
  newQuarter(s, r);
}

function pickRandom(s, r, skip) {
  const pool = EVENTS.filter(e => e.w && !s.used.includes(e.id) && !skip.includes(e.id) && (!e.cond || e.cond(s)));
  if (!pool.length) return null;
  const ws = pool.map(e => e.weight ? e.weight(s) : e.w);
  let x = r() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { x -= ws.at(i); if (x <= 0) return pool.at(i).id; }
  return pool.at(-1).id;
}
// 매 판 정기 이벤트 순서를 섞는다. 취임 첫 인선·중간선거·퇴임만 제자리.
function planFixed(s, r) {
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plan = { 1: 'cabinet', 8: 'midterm', 20: 'retire' };
  const put = (id, qs) => { const free = shuf(qs.filter(q => !plan[q])); if (free.length) plan[free[0]] = id; };
  put('press100', [2, 3]);
  put('budget1', [2, 3, 4, 5, 6]);
  shuf(['succession', 'election_law', 'final_pardon']).forEach(id => put(id, [15, 16, 17, 18, 19]));
  shuf(['wage', 'prosecution', 'birth', 'medical', 'pension', 'region', 'alliance', 'pardon', 'constitution']).slice(0, 6)
    .forEach(id => put(id, [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]));
  s.plan = plan;
}
function pickEvent(s, r) {
  const q = s.q;
  const fixed = s.plan ? s.plan[q] : (EVENTS.find(e => e.q === q) || {}).id;
  if (fixed) return fixed;
  const dueI = s.queue.findIndex(c => c.at <= q);
  if (dueI >= 0) return s.queue.splice(dueI, 1)[0].id;
  return r() < 0.6 ? pickRandom(s, r, []) : null;
}

// 분기마다 결정 이벤트 0~1개, 밀린 후속 사건이나 15% 확률로 1개 더
function newQuarter(s, r) {
  s.q += 1;
  s.pends = [];
  if (s.q === 1 && !s.plan) planFixed(s, r);
  const id = pickEvent(s, r);
  if (id) s.pends.push({ id, at: s.week + ri(r, 2, 6) });
  if (s.q < 20) {
    const dueI = s.queue.findIndex(c => c.at <= s.q);
    const id2 = dueI >= 0 ? s.queue.splice(dueI, 1)[0].id : r() < 0.15 ? pickRandom(s, r, id ? [id] : []) : null;
    if (id2) s.pends.push({ id: id2, at: s.week + ri(r, 8, 11) });
  }
}

// 한 주가 흐른다
function tick(s) {
  if (s.phase !== 'run') return;
  const r = rng(s);
  s.week += 1;
  // 사소한 사건
  if (r() < 0.2) {
    const pool = MINOR.map((m, i) => i).filter(i => !s.minorUsed.slice(-14).includes(i));
    const i = pool[Math.floor(r() * pool.length)];
    s.minorUsed.push(i);
    const [t, fx] = MINOR[i];
    feed(s, 'minor', t, '', applyFx(s, r, fx));
  }
  // 국회 표결
  for (const b of s.bills.filter(b => b.at <= s.week)) {
    const p = PO[b.id];
    if (r() < b.p) {
      const d = applyFx(s, r, p.fx);
      leanAdj(s, r, p.lean, d);
      (s.res ??= {})[b.id] = 'ok';
      feed(s, 'bill-ok', `${p.hd} 국회 통과`, `찬성 ${ri(r, 151, 210)}표 · 통과 확률 ${Math.round(b.p * 100)}%였다`, d);
    } else {
      const d = applyFx(s, r, 'sup-0');
      (s.res ??= {})[b.id] = 'no';
      feed(s, 'bill-no', `${p.hd} 국회 통과 실패`, `야당 반대로 무산 · 통과 확률 ${Math.round(b.p * 100)}%였다`, d);
    }
  }
  s.bills = s.bills.filter(b => b.at > s.week);
  // 결정 이벤트
  if (s.pends && s.pends.length && s.week >= s.pends[0].at) { s.cur = s.pends.shift().id; s.phase = 'event'; }
  // 분기 말
  if (s.week % 13 === 0) quarterEnd(s, r);
}

function leanAdj(s, r, lean, d) {
  if (!lean) return null;
  const old = s.v.sup;
  s.v.sup = clamp(old + (lean === s.lean ? ri(r, 2, 4) : -ri(r, 1, 3)));
  d.sup = (d.sup || 0) + s.v.sup - old;
  return lean === s.lean ? '지지층이 환호했다' : '지지층 일부가 실망했다';
}

function propose(s, id) {
  const p = PO[id];
  if (!p || (s.cd[id] || 0) > s.week || s.phase !== 'run') return null;
  const r = rng(s);
  s.cd[id] = s.week + p.cd;
  if (p.bill) {
    const pc = passChance(s);
    if (s.res) delete s.res[id];
    s.bills.push({ id, at: s.week + ri(r, 2, 4), p: pc });
    feed(s, 'bill', `${p.hd} 국회 제출`, `표결까지 2~4주 · 지금 국회 관계로 보면 통과 확률 ${Math.round(pc * 100)}%`);
    return 'bill';
  }
  let fx = p.fx, t = p.hd, sub = p.d;
  if (id === 'summit_opp' && r() < 0.35) { fx = 'asm-0 med+0'; sub = '서로 할 말만 하고 헤어졌다'; }
  if (id === 'press') { if (r() < 0.6) sub = '막힘 없는 답변에 호평이 나왔다'; else { fx = 'med+0 sup-0'; sub = '말실수 하나가 하루 종일 기사에 올랐다'; } }
  if (id === 'reshuffle') sub = `${s.staff.chief} 비서실장 유임, 장관 5명 교체`;
  const d = applyFx(s, r, fx);
  feed(s, 'act', t, sub, d);
  return 'act';
}

function choose(s, i) {
  const r = rng(s);
  const e = EV[s.cur];
  const c = e.ch[i];
  let fx = c.fx, hd = c.hd, m = c.m, mood = null, pen = c.pen || 0;
  if (c.x) { const o = c.x(s, r); if (o) { fx = (o.fx !== undefined ? o.fx : fx); hd = o.hd || hd; m = o.m !== undefined ? o.m : m; mood = o.mood || null; pen += o.pen || 0; } }
  const d = applyFx(s, r, fx);
  const note = leanAdj(s, r, c.lean, d);
  if (!s.used.includes(e.id)) s.used.push(e.id);
  (c.fl || []).forEach(f => s.f[f] = true);
  if (c.ev) s.evasive += 1;
  s.decisions += 1;
  s.pen += pen;
  if (c.chain) { const [id, after2, p] = c.chain; if (r() < p) s.queue.push({ id, at: s.q + after2 }); }
  const impact = VIS.reduce((a, k) => a + Math.abs(d[k] || 0), 0) + Math.abs(d.leg || 0);
  if (e.crisis) { const net = VIS.reduce((a, k) => a + (d[k] || 0), 0); s.crisis.push(Math.max(0, Math.min(100, 50 + net * 2.5))); }
  if (m) s.log.push({ q: s.q, m, impact: impact + (e.q ? 0 : 3) + (mood ? 10 : 0), id: e.id });
  feed(s, 'dec', hd, `${e.t} · 결정: ${c.l}${note ? ' · ' + note : ''}`, d);
  s.last = { hd, mood };
  s.cur = null;
  s.phase = 'run';
  if (s.over) { s.phase = 'end'; s.result = finish(s); }
}

function quarterEnd(s, r) {
  const v = s.v, h = s.h;
  const f = s.focus;
  if (f) { v[f] = clamp(v[f] + 2); if (f !== 'asm') v.bud = clamp(v.bud - 1); }
  v.sup = clamp(v.sup + ((v.eco + v.wel) / 2 - v.sup) * 0.12 + (h.med - 50) * 0.04 + (r() * 4 - 2));
  if (v.bud < 30) v.eco = clamp(v.eco - 2);
  if (v.bud <= 5) { v.eco = clamp(v.eco - 3); v.sup = clamp(v.sup - 2); }
  if (v.asm < 25) v.sup = clamp(v.sup - 1);
  if (s.q >= 13) { v.asm = clamp(v.asm - 1); h.cro = clamp(h.cro + 2); v.sup = clamp(v.sup - 1); }
  s.hist.push({ ...v });
  if (v.sup < 5) s.low += 1; else s.low = 0;
  if (s.low >= 2) s.over = 'collapse';
  if (!s.over && s.q >= 6 && v.sup < 15 && v.asm < 30 && !s.queue.some(c => c.id === 'impeach') && !s.f.impeach_once) {
    s.f.impeach_once = true; s.queue.push({ id: 'impeach', at: s.q + 1 });
  }
  if (s.q % 4 === 0 && s.q < 20) feed(s, 'sys', `임기 ${s.q / 4}년 차가 지났다`, `분기 지지율 ${v.sup}%`);
  if (s.over || s.q >= 20) { s.phase = 'end'; s.result = finish(s); return; }
  newQuarter(s, r);
}


// ===== 결과 =====
const GRADES = [
  ['S', 58, '교과서에 실린'], ['A', 51, '존경받는'], ['B', 44, '무난했던'],
  ['C', 37.5, '평가가 엇갈리는'], ['D', 31, '실패한'], ['F', -999, '임기를 채우지 못한']
];
function score(s) {
  const avg = s.hist.length ? s.hist.reduce((a, x) => a + VIS.reduce((b, k) => b + x[k], 0) / VIS.length, 0) / s.hist.length : 50;
  const C = s.crisis.length ? s.crisis.reduce((a, b) => a + b, 0) / s.crisis.length : 50;
  const R = Math.max(0, 100 - 22 * s.evasive);
  const parts = { avg, final: s.v.sup, leg: s.h.leg, crisis: C, resolve: R, pen: s.pen + (s.f.broken_promise ? 3 : 0) };
  const total = 0.25 * avg + 0.20 * s.v.sup + 0.20 * s.h.leg + 0.15 * C + 0.10 * R - parts.pen;
  return { total: Math.round(total * 10) / 10, parts };
}
function finish(s) {
  const sc = score(s);
  let g = GRADES.find(x => sc.total >= x.at(1));
  if (s.over) g = GRADES.at(-1);
  const best = [['eco', '경제 대통령'], ['wel', '서민의 대통령'], ['sec', '안보 대통령'], ['asm', '통합의 대통령']]
    .map(([k, n]) => [s.v[k] - s.v0[k] + s.v[k] / 4, n]).sort((a, b) => b[0] - a[0]);
  let noun = best[0][1];
  if (s.h.leg >= 65) noun = '시대를 앞서간 개혁가';
  if (s.f.pension_reform && s.v.sup < 35) noun = '욕먹으며 개혁한 대통령';
  if (s.over === 'collapse') noun = '민심을 잃은 대통령';
  const title = g.at(2) + ' ' + noun;
  return { grade: g.at(0), title, score: sc, summary: summarize(s, title) };
}

function josa(w, pair) { // pair: '은는' '을를' '이가' '으로로'
  const c = w.charCodeAt(w.length - 1);
  const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
  if (pair === '으로') { const jong = has ? (c - 0xAC00) % 28 : 0; return w + (has && jong !== 8 ? '으로' : '로'); }
  return w + (has ? pair[0] : pair[1]);
}

function ro(w) {
  const c = w.charCodeAt(w.length - 1);
  const j = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0;
  return j === 0 || j === 8 ? '로' : '으로';
}
function summarize(s, title) {
  const sc = SCENARIOS[s.sc];
  const n = 20 + (s.no || 1);
  const out = [];
  out.push(`${s.party} 소속 제${n}대 대통령 ${josa(s.name, '은는')} 지지율 ${s.v0.sup}%로 ${s.minority ? '야당이 다수인' : '여당이 다수인'} 국회, ${sc.t}에 취임했다.`);
  const picks = s.log.filter(x => x.id !== 'retire').slice().sort((a, b) => b.impact - a.impact).slice(0, 4).sort((a, b) => a.q - b.q);
  const lead = ['임기 첫해에는', '임기 2년 차에는', '임기 3년 차에는', '임기 4년 차에는', '임기 마지막 해에는'];
  let lastY = -1;
  for (const p of picks) {
    const y = Math.min(4, Math.floor((p.q - 1) / 4));
    out.push((y !== lastY ? lead.at(y) + ' ' : '또 ') + p.m + '.');
    lastY = y;
  }
  if (s.over === 'impeached') out.push('결국 탄핵소추안이 가결되며 임기를 채우지 못했다.');
  else if (s.over === 'collapse') out.push('지지율이 바닥을 뚫자 결국 스스로 물러났다.');
  else {
    const ret = s.log.find(x => x.id === 'retire');
    out.push(`퇴임 지지율은 ${s.v.sup}%였다.` + (ret ? ' ' + ret.m + '.' : ''));
  }
  out.push(`역사는 ${josa(s.name, '을를')} '${title}'${ro(title)} 기억한다.`);
  return out;
}

if (typeof module !== 'undefined') module.exports = { STATS, HIDDEN, VIS, SCENARIOS, TONES, PRIORITIES, EVENTS, EV, POLICIES, PO, MINOR, SCENES, scene, passChance, newGame, begin, tick, propose, choose, score, finish, mulberry };
