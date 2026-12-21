# politic

**운수대통** — 어느 날 아침 눈을 떠 보니 대통령이 되어 있는 당신이 5년 임기 동안 국정을 운영하는 가상 정치 시뮬레이션 게임.

## 플레이

- `index.html`을 브라우저로 열면 바로 실행됩니다 (설치·빌드 불필요, 한 파일에 모두 포함).
- GitHub Pages가 켜져 있으면 `https://tarcittarcit.github.io/politic/` 에서 플레이할 수 있습니다.

## 수정 방법

`src/`의 파일을 고친 뒤 `sh build.sh`를 실행하면 `index.html`이 다시 만들어집니다. `index.html`을 직접 고쳐도 되지만, 그 경우 `src/`와 내용이 달라집니다.

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 실행용 단일 파일 (아래 소스를 합친 결과) |
| `build.sh` | `src/` 조각을 합쳐 `index.html` 생성 |
| `src/head.html` | HTML 머리말과 스타일 |
| `src/engine.js` | 게임 엔진 (상태, 이벤트, 정책, 점수) |
| `src/art.js` | 장면 그림(SVG) |
| `src/glossary.js` | 정치 용어 단어장 내용 (단어, 뜻, 예시, 게임 속 의미). 용어를 더하려면 여기에 한 줄 추가 |
| `src/ui.js` | 화면 그리기, 입력 처리, 도움말(? 버튼), 단어장 화면과 본문 속 용어 밑줄 |
| `src/sim.js` | 밸런스 시뮬레이터: `node src/sim.js 10000` |
| `src/quant.json` | 시뮬레이션으로 얻은 점수 분위수 (등급 계산용) |
