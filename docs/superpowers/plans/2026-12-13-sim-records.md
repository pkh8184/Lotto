# 100만 회 시뮬레이션 기록 보기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 100만 회 시뮬레이션의 각 회 결과(6개 번호)를 페이지/이동/조합 검색/CSV로 보고, 번호별 등장 횟수를 전부 표시한다.

**Architecture:** 결과를 저장하지 않고, 같은 시드로 브라우저 Worker에서 재생성한다. `simulate`의 추첨 로직을 공용 스트림으로 분리해 집계와 재생성이 반드시 같은 결과를 내게 한다.

**Tech Stack:** 기존과 동일 (TS, Vite, Vitest).

**Spec (사용자 합의, 2026-12-13):**
- 대상: 공식 추천(기본 가중치) + 내가 가중치를 바꿔 돌린 결과.
- 기록 보기: 한 페이지 100개, 이전/다음, N번째로 이동(1~1,000,000).
- 조합 검색: 6개 번호 입력 → 100만 회 중 등장 횟수와 위치(최대 1,000개 표시).
- CSV 다운로드: 100만 줄 `index,n1,...,n6` (오름차순).
- 번호별 등장 횟수: 45개 번호 전부, 횟수(천 단위 구분), 비율, 기준선(600만/45 ≈ 133,333) 대비 차이, 막대 표시, 번호순/횟수순 정렬.

## Global Constraints
- UI 문자열은 `src/strings/ko.ts`의 `STR`에만. 하단 여백 120px 유지. innerHTML 금지.
- 기존 공식 추천 결과(`public/data/recommendations.json`의 1255회 counts/top10)가 리팩터링 후에도 **완전히 동일**해야 한다.
- 재생성 시 history = `draws.filter(d => d.round < targetRound)`, weights, seed = targetRound, iterations = 1,000,000.
- 무거운 계산은 모두 Worker. UI 멈춤 금지.

## Review Focus
1. 재생성 결과가 집계(counts)와 불일치 → 테스트로 고정.
2. 이동 입력값 범위 밖/소수/빈값 → 1~1,000,000으로 보정.
3. 조합 검색 입력: 중복·범위 밖·6개 미만 → 안내 문구, 검색 안 함.
4. 가중치 바꿔 돌린 결과가 없을 때 "내 결과" 선택 불가.
5. CSV 생성 중 버튼 비활성, 완료 후 다운로드.

---

### Task 1: 엔진 — 추첨 스트림과 재생성 함수

**Files:** Modify `src/engine/simulate.ts`; Create `src/engine/records.ts`; re-export in `src/engine/index.ts`; Test `tests/records.test.ts`

**Interfaces (Produces):**
- `createDrawStream(scores: number[], seed: number): (out: number[]) => void` — 호출마다 다음 1회 추첨 6개(번호 1~45, 추첨 순서)를 `out`에 채움. `simulate`는 이것만 사용해 집계.
- `drawRange(scores: number[], seed: number, from: number, count: number): number[][]` — from은 1부터. 각 회 오름차순.
- `findCombo(scores: number[], seed: number, iterations: number, combo: number[], limit?: number /*1000*/): { total: number; indices: number[] }`
- `recordsCsv(scores: number[], seed: number, iterations: number): string[]` — 헤더 `index,n1,n2,n3,n4,n5,n6` 포함, 100,000줄 단위 청크 배열.

- [ ] Step 1: 테스트 — (a) 실제 `public/data/draws.json`(round<1255)·DEFAULT_WEIGHTS·seed 1255·1,000,000회 `simulate` counts가 `public/data/recommendations.json`의 1255회 counts와 동일; (b) `drawRange(…,1,2000)` 집계 = `simulate(…,2000,…)` counts; (c) `drawRange(from=501,count=5)` = `drawRange(1,505)`의 마지막 5개; (d) `findCombo`로 `drawRange` 777번째 조합 검색 시 indices에 777 포함; (e) `recordsCsv` 줄 수 = iterations+1.
- [ ] Step 2: FAIL 확인
- [ ] Step 3: 구현 (simulate 리팩터링은 난수 소비 순서·부동소수 연산 순서를 바꾸지 않는다)
- [ ] Step 4: PASS, `npx tsc --noEmit`
- [ ] Step 5: (커밋은 사용자 확인 후)

### Task 2: 화면 — 기록 보기, 조합 검색, CSV, 번호별 등장 횟수

**Files:** Create `src/ui/records.ts`, `src/ui/counts.ts`; Modify `src/worker.ts`, `src/main.ts`, `src/strings/ko.ts`, `src/style.css`; Test `tests/strings.test.ts`(기존 유지)

**Interfaces:**
- Worker 요청 추가: `{ seq, kind:'records', history, weights, seed, from, count }` → `number[][]`; `{ kind:'search', …, combo }` → `{total, indices}`; `{ kind:'csv', … }` → `Blob`(text/csv).
- 배치: "이번 주 추천" 다음에 "번호별 등장 횟수", 그 다음 "100만 회 시뮬레이션 기록".
- 대상 전환: 공식 / 내 결과(커스텀 실행 후 활성). 번호별 등장 횟수도 같은 대상 기준.

- [ ] Step 1: 구현
- [ ] Step 2: `npm test`, `npx tsc --noEmit`, `npm run build` 통과
- [ ] Step 3: 브라우저 캡처로 모바일/PC 확인
