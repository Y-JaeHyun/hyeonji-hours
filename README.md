# 연차 하루, 현지 몇 시간?

2027년 연휴에 연차를 며칠 붙이면 여행지에서 **깨어 있는 시간**이 몇 시간인지 세어, AI가 추천한 나라끼리 견줘 보는 사이트입니다. 데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/places-travel-countries)

## 하는 일

- GenRank.com API v2에서 국가 지수의 질문과 AI 서비스별 답을 매주 한 번 받습니다.
- 휴가 일정을 비행, 공항, 자는 시간, 깨어 있는 시간으로 나눕니다. 시차와 서머타임을 따릅니다.
- 결과를 정적 페이지로 만들어 GitHub Pages에 올립니다. 서버가 없고, API 키는 저장소 비밀값으로만 씁니다.

## 명령

Node 22.18 이상이 필요합니다.

- `npm ci`: 처음 한 번 실행합니다.
- `GENRANK_API_KEY=... npm run fetch`: 이번 주 자료를 `data/genrank.json`에 받습니다. 약 9회를 씁니다.
- `npm run build`: `dist/`에 사이트를 만듭니다. 자료가 없으면 추천 정보 없이 계산만 나옵니다.
- `npm run check`, `npm test`: 타입과 계산을 확인합니다.

## 알아 둘 점

- 비행시간은 대표 공항까지의 거리로 어림한 값입니다. 직항 여부는 `src/places.ts`에 직접 적었습니다.
- 공휴일은 `src/calendar.ts`에 있습니다. 임시공휴일이 정해지면 추가합니다.
- 받은 순위가 비어 있거나 API가 실패하면 배포를 멈춰, 지난주 사이트가 그대로 남습니다.
- 공항 좌표는 [OurAirports](https://ourairports.com/data/)의 퍼블릭 도메인 자료입니다.
