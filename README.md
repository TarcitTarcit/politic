# politic

**5천만분의 1: 대통령** — 가상의 한율공화국 대통령이 되어 5년 임기 동안 국정을 운영하는 브라우저 정치 시뮬레이션 게임.

## 플레이

- `index.html`을 브라우저로 열면 바로 실행됩니다 (설치·빌드 불필요, 한 파일에 모두 포함).
- GitHub Pages가 켜져 있으면 `https://tarcittarcit.github.io/politic/` 에서 플레이할 수 있습니다.

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 실행용 단일 파일 (아래 소스를 합친 결과) |
| `src/head.html` | HTML 머리말과 스타일 |
| `src/engine.js` | 게임 엔진 (상태, 이벤트, 정책, 점수) |
| `src/ui.js` | 화면 그리기와 입력 처리 |
| `src/sim.js` | 밸런스 시뮬레이터: `node src/sim.js 10000` |
| `src/quant.json` | 시뮬레이션으로 얻은 점수 분위수 (등급 계산용) |
