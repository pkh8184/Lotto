# 로또 번호 추천 연구 사이트 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 점수 규칙 + 100만 회 시뮬레이션으로 매주 추천 10개를 생성·기록하고, 브라우저에서 가중치 조절/백테스트가 가능한 정적 사이트.

**Architecture:** `src/engine/`의 순수 TS 엔진을 Node 주간 스크립트(`scripts/weekly.ts`, GitHub Actions)와 브라우저(Web Worker)가 공유. 결과는 `public/data/*.json`에 커밋되고 Vite 빌드 결과를 GitHub Pages로 배포.

**Tech Stack:** TypeScript, Vite (vanilla, 프레임워크 없음), Vitest, tsx, GitHub Actions, GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-13-lotto-recommender-design.md`

## Global Constraints
- 비용 0원. 외부 데이터는 `https://smok95.github.io/lotto/results/all.json`, `.../results/{n}.json` 만 사용.
- UI 문자열은 전부 `src/strings/ko.ts`의 `STR` 객체에서 가져온다. TS/HTML에 한국어 문자열 하드코딩 금지.
- 페이지 하단 여백 `padding-bottom: 120px`.
- `public/robots.txt`는 `Disallow: /`, `index.html`에 `<meta name="robots" content="noindex,nofollow">`.
- Vite `base: '/Lotto/'` (저장소 pkh8184/Lotto).
- "확률이 높아진다" 류 문구 금지. 연구/참고용 고지 필수.
- 시뮬레이션 기본 1,000,000회, 시드 = 대상 회차 번호.

## Review Focus
1. 데이터 회차 누락/중복(재시도 실행 시 같은 회차 두 번 추가) → 회차 기준 중복 제거, 오름차순 정렬.
2. 모든 가중치 0 또는 슬라이더 최대로 점수가 0 이하 → 점수 하한 0.01 유지, 시뮬레이션 정상.
3. 새 회차 데이터 미게시(토 21:30 실행 시) → 스크립트가 실패 없이 종료, 기존 파일 유지.
4. 같은 대상 회차 추천을 재실행 → recommendations.json에 중복 항목 없이 교체.
5. 히스토리가 10회 미만(백테스트 초반) → 규칙이 있는 데이터만으로 계산, 예외 없음.

---

## 공용 타입 (`src/engine/types.ts`, Task 1에서 생성)

```ts
export type Draw = { round: number; date: string; numbers: number[]; bonus: number };
export type RuleKey = 'lastDraw' | 'recent5' | 'recent10' | 'gap' | 'lastDigit' | 'frequency';
export type Weights = Record<RuleKey, number>; // 세기 0~2, 0=끔, 1=기본
export type ScoreDetail = { n: number; score: number; factors: Record<RuleKey, number> };
export type Recommendation = {
  targetRound: number; generatedAt: string; top10: number[]; counts: number[];
  combos: number[][]; actual: number[] | null; hits: number | null;
};
```

---

### Task 1: 프로젝트 골격 + 난수 + 데이터 정규화

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/engine/types.ts`, `src/engine/rng.ts`, `src/engine/draws.ts`
- Test: `tests/rng.test.ts`, `tests/draws.test.ts`

**Interfaces:**
- Produces: `mulberry32(seed: number): () => number` (0≤x<1); `normalizeDraws(raw: unknown[]): Draw[]` (smok95 형식 `{draw_no, numbers, bonus_no, date}` → Draw, 회차 중복 제거, 오름차순, numbers 오름차순)
- scripts: `test` = `vitest run`, `build` = `vite build`, `weekly` = `tsx scripts/weekly.ts`

- [ ] Step 1: 테스트 작성 — `mulberry32(1)` 두 번 생성 시 같은 수열, 값 범위 [0,1); `normalizeDraws`에 회차 2,1,2 입력 → 결과 round `[1,2]`, numbers 정렬, bonus 매핑.
- [ ] Step 2: `npm test` → FAIL 확인
- [ ] Step 3: 구현 (npm init, devDeps: typescript vite vitest tsx @types/node)
- [ ] Step 4: `npm test` → PASS
- [ ] Step 5: Commit `feat: scaffold project, rng, draw normalization`

### Task 2: 점수 엔진

**Files:** Create `src/engine/score.ts`; Test `tests/score.test.ts`

**Interfaces:**
- Consumes: `Draw`, `Weights`, `RuleKey`
- Produces: `DEFAULT_WEIGHTS: Weights` (전부 1); `scoreNumbers(history: Draw[], w: Weights): ScoreDetail[]` (길이 45, n=1..45, history 오름차순·마지막이 최신)

규칙(s = 해당 가중치, 각 factor = 1 + s×delta, 최종 score = max(0.01, 곱)):
- lastDraw: 직전 회차 6개 → delta −0.5
- recent5: 최근 5회 출현 c≥2 → delta 0.10 + 0.05×(c−2)
- recent10: 최근 10회 출현 c≥4 → delta 0.10 + 0.05×(c−4)
- gap: 마지막 출현 후 지난 회차 수 g (직전 회차 출현 = 0, 미출현 = history 길이) → delta min(0.02×g, 0.40)
- lastDigit: 직전 회차 끝자리 집합에 속하고 직전 당첨번호가 아님 → delta −0.05
- frequency: 전체 출현 f, 평균 m → delta 0.5×(f/m − 1); history 비면 0

- [ ] Step 1: 테스트 — 직전 [11,21,2,3,4,5]일 때 1·31·41의 lastDigit factor 0.95, 21의 lastDigit 1 & lastDraw 0.5; 5회 중 3회 나온 번호 recent5 factor 1.15; 30회 미출현 gap factor 1.40(상한); 가중치 0이면 모든 factor 1; lastDraw 가중치 2 → score 0.01 하한; 빈 history → 45개 전부 score 1.
- [ ] Step 2: FAIL 확인
- [ ] Step 3: 구현
- [ ] Step 4: PASS
- [ ] Step 5: Commit `feat: scoring rules`

### Task 3: 시뮬레이션 + 비인기 조합

**Files:** Create `src/engine/simulate.ts`, `src/engine/combos.ts`; Test `tests/simulate.test.ts`, `tests/combos.test.ts`

**Interfaces:**
- Produces: `simulate(scores: number[], iterations: number, seed: number): { counts: number[]; top10: number[] }` — scores/counts 길이 45(인덱스 0 = 번호 1). 매 회 점수 비례 6개 비복원 추첨. top10은 counts 내림차순(동률 시 작은 번호 우선), 오름차순 정렬해 반환.
- Produces: `isPopularPattern(c: number[]): boolean` — 전부 ≤31, 연속 3개 이상, 같은 끝자리 4개 이상, 등차수열(6개) 중 하나라도 해당; `unpopularCombos(top10: number[], count: number, seed: number): number[][]` — C(10,6) 중 비인기 조합을 시드 셔플 후 count개, 각 조합 오름차순.

- [ ] Step 1: 테스트 — 같은 시드 같은 결과; counts 합 = iterations×6; 한 번호 점수 100·나머지 1이면 그 번호 count ≥ 0.9×iterations; 점수 0.01인 번호는 top10 밖. `isPopularPattern([1,2,3,10,20,30])` true, `[3,9,15,21,27,33]` true, `[2,13,24,35,40,44]` false; `unpopularCombos` 결과 모두 비인기·top10 부분집합·count개.
- [ ] Step 2: FAIL
- [ ] Step 3: 구현
- [ ] Step 4: PASS + `iterations=1_000_000` 실행 시간 측정(목표 < 3s, 테스트 아님 — 로그로 확인)
- [ ] Step 5: Commit `feat: weighted simulation and unpopular combos`

### Task 4: 추천 조립 + 백테스트

**Files:** Create `src/engine/recommend.ts`, `src/engine/backtest.ts`, `src/engine/index.ts`(re-export); Test `tests/recommend.test.ts`, `tests/backtest.test.ts`

**Interfaces:**
- Produces: `recommend(history: Draw[], w: Weights, iterations?: number /*1e6*/): Recommendation` — targetRound = 마지막 회차+1, seed = targetRound, combos = unpopularCombos(top10,5,seed), actual/hits null.
- Produces: `backtest(history: Draw[], w: Weights, n?: number /*100*/): { rows: { round: number; picks: number[]; hits: number }[]; avgHits: number; baseline: number }` — 각 회차 r에 대해 r 이전 데이터만으로 scoreNumbers 상위 10개(동률 작은 번호 우선) vs 실제 6개. baseline = 10×6/45.

- [ ] Step 1: 테스트 — recommend targetRound·top10 길이 10·combos 5개; backtest가 미래 데이터를 쓰지 않음(r회차 picks는 history.slice(0,idx)로 계산한 값과 동일); n > 가용 회차여도 예외 없음; baseline ≈ 1.3333.
- [ ] Step 2: FAIL
- [ ] Step 3: 구현
- [ ] Step 4: PASS
- [ ] Step 5: Commit `feat: recommend and backtest`

### Task 5: 주간 스크립트 + GitHub Actions

**Files:** Create `scripts/weekly.ts`, `src/engine/history.ts`, `.github/workflows/weekly.yml`, `public/data/draws.json`, `public/data/recommendations.json`; Test `tests/history.test.ts`

**Interfaces:**
- Produces: `mergeDraws(existing: Draw[], incoming: Draw[]): Draw[]`; `upsertRecommendation(list: Recommendation[], rec: Recommendation, draws: Draw[]): Recommendation[]` — targetRound 같은 항목 교체, 모든 항목에 대해 해당 회차가 draws에 있으면 actual·hits(top10과 겹친 수) 채움, targetRound 오름차순.
- weekly.ts: draws.json 비었으면 all.json, 아니면 last+1부터 `{n}.json`을 404 날 때까지 가져옴(네트워크 오류 시 기존 유지·exit 0) → merge → recommend(DEFAULT_WEIGHTS) → upsert → 파일 저장.
- workflow: cron `30 12 * * 6`, `0 0 * * 0`, workflow_dispatch, push(main). 잡: npm ci → npm test → npm run weekly → 변경 시 commit/push (`contents: write`) → build → actions/deploy-pages.

- [ ] Step 1: 테스트 — mergeDraws 중복 제거; upsert 같은 targetRound 교체·hits 계산·미추첨 회차 null.
- [ ] Step 2: FAIL
- [ ] Step 3: 구현 후 `npm run weekly` 로컬 실행 → draws.json 1254회, recommendations.json targetRound 1255.
- [ ] Step 4: PASS
- [ ] Step 5: Commit `feat: weekly pipeline and workflow`

### Task 6: 웹 화면

**Files:** Create `index.html`, `src/main.ts`, `src/ui/*.ts`, `src/worker.ts`, `src/strings/ko.ts`, `src/style.css`, `public/robots.txt`; Test `tests/strings.test.ts`

**Interfaces:**
- Consumes: engine index, `public/data/*.json` (`import.meta.env.BASE_URL + 'data/...'`)
- Worker 메시지: in `{ history: Draw[]; weights: Weights; iterations: number }` → out `Recommendation`

화면 섹션(스펙 순서): 이번 주 추천 10개 + 비인기 조합 5개 / 번호별 점수 표(규칙 factor) / 가중치 슬라이더(0~2, 0.1단위) + 다시 시뮬레이션(진행 중 버튼 비활성) / 지난 추천 기록·적중 / 백테스트(최근 100회, 평균 적중 vs 1.33) / 하단 고지.

- [ ] Step 1: 테스트 — `src/` 아래 `.ts`(strings 제외)와 `index.html`에 한글 문자(`/[가-힣]/`)가 없음.
- [ ] Step 2: FAIL(파일 생성 전엔 strings 파일 없음 → 테스트가 STR 존재도 확인)
- [ ] Step 3: 구현
- [ ] Step 4: `npm test` PASS, `npm run build` 성공, `npx vite preview`로 화면 확인
- [ ] Step 5: Commit `feat: web UI`
