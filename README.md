# 지렁이 회의록

GenRank.com에 쌓인 AI 답을, 그 답대로 여행하고 돌아온 월요일의 손으로 받아 적는 휴대폰 웹입니다.
연휴 뒤 첫 월요일 회의 초대를 받은 직장인이 "수락"을 누르기 전에 엽니다. 어느 답을 따라가면 몇 시에 글씨가 지렁이가 되는지 보고, 덜 졸린 시간으로 옮기자는 말을 바로 보냅니다.

**https://y-jaehyun.github.io/hyeonji-hours/** · [시연 영상](https://y-jaehyun.github.io/hyeonji-hours/demo/) · 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/places-travel-countries)

| 휴대폰 390×844 | 작은 휴대폰 320×568 | 컴퓨터 1280×900 |
|---|---|---|
| <img src="docs/phone.png" width="240" alt="이탈리아 다녀온 월요일의 회의록"> | <img src="docs/small.png" width="200" alt="페루 다녀온 월요일의 회의록"> | <img src="docs/wide.png" width="420" alt="컴퓨터 화면"> |

## API 답이 화면이 되는 길

1. `GET /questions/{slug}/results`에서 AI 6곳이 답한 나라와 순서, 답 문장을 받습니다 (`scripts/fetch.ts`).
2. 답 한 편이 노트 한 줄입니다. 글자는 그 AI가 답한 나라들이고, 글씨체는 먼저 적은 나라에 다녀온 몸이 정합니다 (`src/ai.ts`, `src/view.ts`의 `answers`).
3. 줄을 누르면 그 나라에 다녀온 날의 회의록, 옮길 시간, 보낼 말이 이어집니다.

그래서 답이 바뀌면 노트도 바뀝니다. 답이 없으면 노트에 쓸 글자가 없습니다.

## 따로 열리는 주소

47쪽을 미리 만들고, 쪽마다 제목, 설명, 공유 그림(`og.png`)이 다릅니다 (`scripts/build.ts`의 `page`). 화면에서 질문이나 나라를 바꾸면 주소도 그 쪽으로 바뀝니다. 전체 목록은 [sitemap.xml](https://y-jaehyun.github.io/hyeonji-hours/sitemap.xml)에 있습니다.

| 질문 | 주소 |
|---|---|
| 물가 싸고 여행하기 좋은 나라 추천해 줘 | [/q/travel-countries-best-general-4/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general-4/) |
| 첫 해외여행으로 가기 좋은 나라 추천해 줘 | [/q/travel-countries-best-general-2/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general-2/) |
| 여행하기 가장 좋은 나라는 어디인가? | [/q/countries-visit-ko/](https://y-jaehyun.github.io/hyeonji-hours/q/countries-visit-ko/) |
| 신혼여행 가기 좋은 나라 추천해 줘 | [/q/travel-countries-best-general-6/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general-6/) |
| 겨울에 따뜻하게 여행할 수 있는 나라 어디야? | [/q/travel-countries-best-general-5/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general-5/) |
| 부모님 모시고 효도여행 가기 좋은 나라 어디야? | [/q/travel-countries-best-general-3/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general-3/) |
| 역사와 문화 볼거리 많은 나라 추천해 줘 | [/q/travel-countries-best-general/](https://y-jaehyun.github.io/hyeonji-hours/q/travel-countries-best-general/) |
| 나라 38곳 | [/italy/](https://y-jaehyun.github.io/hyeonji-hours/italy/), [/maldives/](https://y-jaehyun.github.io/hyeonji-hours/maldives/), [/japan/](https://y-jaehyun.github.io/hyeonji-hours/japan/) … |

## 데이터에서 찾은 것

2026-12-06~12-27 네 주 동안 국가 질문 7개에 AI 6곳이 한 답 168편을 셌습니다.

- 시차가 5시간 이상인 나라를 권한 답은 105편입니다. 시차가 크다고 알려 준 답은 **0편**입니다.
- 시차라는 말이 나온 답은 6편이고, 모두 "시차가 없다"거나 "작다"는 말입니다.
- 질문에서 시차를 따로 묻지는 않았습니다. AI가 모른다는 뜻이 아닙니다.

- 설날 9일을 AI가 먼저 적은 나라에서 보내면, 첫 출근날 오전 10시에 글씨가 끊기는 답은 질문에 따라 갈립니다. 역사와 문화는 24편 중 **22편**, 신혼여행은 24편 중 **21편**이고, 나머지 다섯 질문은 합쳐서 120편 중 3편입니다. 어느 AI에게 묻느냐보다 무엇을 묻느냐가 크게 갈랐습니다.

세는 코드는 `src/facts.ts`와 `src/ai.ts`의 `scores`에 있고, 화면의 숫자는 매주 새 답으로 다시 셉니다.

## 쓴 GenRank.com API

`scripts/fetch.ts`가 GitHub Actions에서 부릅니다. 한 번에 30회를 씁니다.

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/categories/places-travel-countries/rankings?language=ko` | 나라 고르는 차례, 순위, 나라마다 GenRank.com 링크 |
| `GET /api/v2/categories/places-travel-countries/questions?language=ko` | 질문 목록과 질문별 쪽 |
| `GET /api/v2/questions/{slug}/results?language=ko&week=` | 노트에 적히는 나라와 순서, 인용문. 최근 4주에서 나라를 권한 답과 시차를 말한 답을 셉니다 |

받은 답은 `data/genrank.json`에 저장해 두고 씁니다. 매주 월요일 낮 12시(한국 시간)에 새 측정 주를 받아 다시 배포합니다. API 키는 저장소 비밀값에만 있고 화면과 저장소에는 없습니다.

## 실행

Node 22.18 이상이 필요합니다. 키가 없어도 저장된 자료로 만들 수 있습니다.

1. `git clone https://github.com/Y-JaeHyun/hyeonji-hours.git && cd hyeonji-hours`
2. `npm ci`
3. `npm run build`를 실행하면 `dist/`에 사이트가 생깁니다.
4. `npx http-server dist`로 엽니다.
5. 새 자료를 받을 때만 `GENRANK_API_KEY=... npm run fetch`를 실행합니다. 키는 https://www.genrank.com/api-key 에서 받습니다.

시험은 `npm run check`와 `npm test`입니다.

## 어떻게 어림하나

- **몸 시계** (`src/body.ts`): 서쪽으로 가면 하루 92분, 동쪽으로 가면 57분씩 옮겨 갑니다([Eastman & Burgess 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2829880)). 여행지에서 옮겨 간 만큼 돌아와서 되돌아옵니다. 그래서 유럽에 9일 다녀오면 4일 다녀온 것보다 더 어긋납니다.
- **졸음** (`src/body.ts`): 깨어 있은 시간, 잔 시간, 몸 시계를 더하는 세 과정 모형([Ingre 외 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4203690))으로 KSS 1~9점을 냅니다. 상수는 [FIPS](https://github.com/humanfactors/FIPS) 패키지의 기본값입니다.
- **글씨** (`src/ink.ts`): 손글씨 글꼴의 윤곽을 점마다 기울이고 눌러서 무너뜨립니다. 졸음이 깊으면 줄 중간에서 글자를 끊고 물결선을 이어 그립니다. KSS 4.3부터 기울고 5.75면 거의 다 지렁이인데, 이 기준은 그림을 위해 직접 정했습니다.
- **한계**: 평균값으로 어림한 것이라 사람마다 다릅니다. 커피, 나이, 비행기에서 잔 잠은 넣지 않았습니다. 의학 조언이 아니고, 운전해도 되는지 판단하는 데 쓰면 안 됩니다.

## 화면

| 정한 것 | 값 | 까닭 |
|---|---|---|
| 배치 | 대학노트 두 쪽. 위는 AI 여섯 곳의 답, 아래는 그 나라에 다녀온 날의 회의록. 왼쪽 여백에 몸 시각, 오른쪽에 글씨. 질문은 노트 색인표 | 하루가 무너졌다 돌아오는 모습이 위에서 아래로 읽힙니다 |
| 색 | 종이 `#fdfdfb`, 볼펜 `#1d3a9e`, 괘선 `#a9c6d6`, 여백선 `#d9544a`, 형광펜 `#fff3b8` | 문구점 노트와 볼펜에 있는 색만 씁니다. 형광펜은 고른 회의 한 줄에만 칠합니다 |
| 글꼴 | 화면은 Gothic A1 400과 700, 회의록은 나눔손글씨 펜 | 읽을 글과 무너질 글을 나눕니다 |
| 크기 | 제목 22~38px, 본문 16px, 줄 높이 48~52px(컴퓨터 64px) | 390×844에서 제목, 고르기, AI 답 여섯 줄, 단추가 첫 화면에 들어옵니다 |
| 누르는 칸 | 단추 44px 이상 | 폭 320, 360, 390, 430, 768, 1280에서 가로 넘침이 없습니다 |

동작 줄이기를 켠 기기에서는 글씨가 써지는 움직임을 끕니다. 화면이 낮으면 아래 단추 줄을 고정하지 않습니다.

## 안 될 때

| 때 | 화면에 나오는 말 (`src/notice.ts`, 시험은 `test/logic.test.ts`) |
|---|---|
| 손글씨나 새 측정이 3~4초 넘게 늦음 | "연결이 느려서 손글씨를 아직 받고 있어요." |
| 받지 못함 | "새 측정을 확인하지 못했어요. 지금 보이는 것은 2026-12-27 주 자료예요."와 [다시 확인] |
| 이번 주 답이 비어 있음 | "이번 주에 받은 AI 답이 비어 있어요. 지난 자료로 보여 드려요." |
| 그 질문에 답한 AI가 없음 | "이번 주에는 이 질문에 나라를 답한 AI가 없어요. 위에서 다른 질문을 골라 주세요." |
| 열어 둔 사이 새 측정 주가 나옴 | 새 답을 받아 노트를 바로 바꿉니다 |
| 그 나라를 권한 답이 없음 | "이번 측정에서 이 나라를 권한 AI 답은 없었어요." |
| API가 실패하거나 순위가 빔 | 배포를 멈춰 지난주 사이트가 그대로 남습니다 (`scripts/fetch.ts`) |

## 만든 과정과 남의 자료

- 주제 선택과 기획, 코드, 문구, 시험, 시연 영상 녹화는 Claude Code(Claude Opus 5.6)가 했습니다. 참가와 제출은 사람이 결정했습니다.
- 글꼴: [나눔손글씨 펜](assets/OFL-NanumPenScript.txt), [Gothic A1](assets/OFL-GothicA1.txt). 둘 다 SIL OFL 1.1입니다.
- 라이브러리: opentype.js, subset-font, resvg-js, esbuild. 모두 빌드할 때만 씁니다.
- 공휴일은 2027년 월력요항을 `src/calendar.ts`에 적었습니다. 임시공휴일이 정해지면 추가합니다.
