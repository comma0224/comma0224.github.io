import { starChance, starCost } from "@/lib/maple/starforce";
import { quantiles } from "@/lib/quantiles";
import { solve } from "@/lib/solve";

// 스타포스 강화 기대값 — 확률·비용 표는 `lib/maple/starforce.ts`(강화 운 통계와 같이 씀)
// 스타캐치는 폐지되어 성공 확률에 이미 들어 있음. 실패해도 단계는 내려가지 않고, 파괴되면 노작 1개로 12성 또는 노작 N개+메소로 그 자리(최대 22성) 복구

const DESTROY_FALLBACK = 12;

export interface Options {
  level: number; // 장비 착용 레벨
  from: number;
  to: number;
  mvp: number; // 0·0.03·0.05·0.1 (17성 이하)
  pcRoom: boolean; // 5% (17성 이하)
  discount30: boolean; // 썬데이 30% 할인
  destroyDown: boolean; // 썬데이 파괴 확률 30% 감소 (21성 이하)
  event51015: boolean; // 5·10·15성 강화 100% 성공
  optimize: boolean; // 성마다 파괴 방지·복구 방법을 가장 싼 쪽으로 자동 선택
  protectStars: number[]; // 직접 고를 때 파괴 방지할 성 (15~17)
  hereStars: number[]; // 직접 고를 때 파괴되면 그 자리 복구할 성 (나머지는 12성 복구)
  onePlus: boolean; // 10성 이하 성공 시 1+1
  itemPrice: number; // 파괴 시 복구에 드는 노작 장비 값 (메소)
}

/** 장비 레벨별 최대 스타포스 (일반 장비) */
export function maxStar(level: number) {
  if (level < 95) return 5;
  if (level < 108) return 8;
  if (level < 118) return 10;
  if (level < 128) return 15;
  if (level < 138) return 20;
  return 30;
}


interface Step {
  success: number; // 0~1
  destroy: number;
  cost: number;
}

/** 현재 성에서 한 번 강화할 때 확률·비용 (할인·이벤트·파괴 방지 반영) */
export function stepOf(o: Options, star: number, protect: boolean): Step {
  const base = starCost(o.level, star);
  const rate = star < 17 ? o.mvp + (o.pcRoom ? 0.05 : 0) : 0;
  let cost = base * (1 - rate) * (o.discount30 ? 0.7 : 1);
  const p = protect && canProtect(star);
  if (p) cost += base * 2; // 파괴 방지 추가 비용은 할인 없음
  if (o.event51015 && (star === 5 || star === 10 || star === 15)) return { success: 1, destroy: 0, cost };
  const ch = starChance(star, "C");
  let destroy = ch.destroy;
  if (o.destroyDown && star <= 21) destroy *= 0.7;
  if (p) destroy = 0;
  return { success: ch.success, destroy, cost };
}

export const canProtect = (star: number) => star >= 15 && star <= 17;

/** 성공하면 가는 성 — 1+1 이벤트는 10성 이하에서 2성 */
const nextStar = (o: Options, star: number) => Math.min(o.to, star + (o.onePlus && star <= 10 ? 2 : 1));

// 파괴 장비 복구 — 노작 1개로 12성, 또는 노작 N개 + 메소로 파괴 직전 단계(최대 22성)
// 메소는 나무위키 표의 200제 값을 장비 레벨³ 에 비례해 환산 (140·160·250제 표 값과 일치)
const RESTORE_200: Record<number, number> = { 15: 4.33e8, 16: 10.5e8, 17: 17.7e8, 18: 40.1e8, 19: 66.5e8, 20: 118e8, 21: 148e8, 22: 242e8 };
const RESTORE_ITEMS: Record<number, number> = { 15: 1, 16: 1, 17: 1, 18: 1, 19: 2, 20: 2, 21: 3, 22: 4 };
export const restoreStar = (star: number) => Math.min(star, 22);
export const restoreMeso = (level: number, star: number) => Math.round((RESTORE_200[restoreStar(star)] * level ** 3) / 200 ** 3);
export const restoreItems = (star: number) => RESTORE_ITEMS[restoreStar(star)];

/** 성마다 고른 행동 — 파괴 방지 여부, 파괴되면 그 자리 복구(true) / 12성 복구(false) */
interface Policy {
  protect: boolean[];
  restoreHere: boolean[];
}

interface Expect {
  cost: number; // 강화 메소 + 노작 값 + 복구 메소
  enhance: number; // 강화 메소만
  restore: number; // 복구 메소
  items: number; // 노작 장비 개수
  destroys: number;
  tries: number;
}

/**
 * 정확한 기대값 — 성마다 "평균 비용(노작 값 포함)"이 가장 적은 파괴 방지·복구 방법을 정책 반복으로 고르고,
 * 같은 정책에서 메소·노작·파괴·시도 수의 기대값을 연립방정식으로 구함 (시뮬레이션 없이)
 */
/** 성마다 선택별 남은 평균 비용 (그 성부터 목표까지, 노작 값 포함) — 고르지 않은 쪽은 null */
interface Compare {
  star: number;
  protectOn: number | null;
  protectOff: number | null;
  fallback: number | null; // 파괴되면 12성 복구
  here: number | null; // 파괴되면 그 자리 복구
}

export function exactExpect(o: Options): { policy: Policy; expect: Expect; perStar: number[]; compare: Compare[] } {
  const lo = Math.min(o.from, DESTROY_FALLBACK);
  const n = o.to - lo; // 상태: lo..to-1
  const policy: Policy = {
    protect: Array.from({ length: 30 }, (_, s) => !o.optimize && o.protectStars.includes(s)),
    restoreHere: Array.from({ length: 30 }, (_, s) => !o.optimize && o.hereStars.includes(s)),
  };
  const steps = (pol: Policy) => Array.from({ length: 30 }, (_, s) => stepOf(o, s, pol.protect[s]));

  // per: 한 번 시도의 값, perDestroy: 파괴 한 번의 값(복구 방법별)
  const evaluate = (pol: Policy, per: (s: number, st: Step) => number, perDestroy: (s: number, here: boolean) => number) => {
    const st = steps(pol);
    const a = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
    for (let s = lo; s < o.to; s++) {
      const i = s - lo;
      const { success, destroy } = st[s];
      a[i][i] += success + destroy; // 실패는 제자리
      const nx = nextStar(o, s);
      if (nx < o.to) a[i][nx - lo] -= success;
      const here = pol.restoreHere[s];
      const dest = here ? restoreStar(s) : DESTROY_FALLBACK;
      if (destroy) a[i][dest - lo] -= destroy;
      a[i][n] = per(s, st[s]) + destroy * perDestroy(s, here);
    }
    return solve(a);
  };
  const destroyCost = (s: number, here: boolean) => (here ? restoreItems(s) * o.itemPrice + restoreMeso(o.level, s) : o.itemPrice);
  const totalCost = (pol: Policy) => evaluate(pol, (_, st) => st.cost, destroyCost);

  let values = totalCost(policy);
  // 이 성에서 (파괴 방지, 복구 방법)을 골랐을 때 남은 평균 — 다른 성은 지금 정책 그대로
  const q = (s: number, protect: boolean, here: boolean) => {
    const V = (x: number) => (x >= o.to ? 0 : values[x - lo]);
    const st = stepOf(o, s, protect);
    const dest = here ? restoreStar(s) : DESTROY_FALLBACK;
    const num = st.cost + st.success * V(nextStar(o, s)) + st.destroy * (destroyCost(s, here) + (dest === s ? 0 : V(dest)));
    const den = st.success + st.destroy - (dest === s ? st.destroy : 0);
    return den > 0 ? num / den : Infinity;
  };
  for (let round = 0; o.optimize && round < 50; round++) {
    let changed = false;
    const V = (s: number) => (s >= o.to ? 0 : values[s - lo]);
    for (let s = lo; s < o.to; s++) {
      // 이 성에서 고를 수 있는 조합을 비교 (다른 성은 지금 값 그대로)
      let best = V(s);
      let pick = { protect: policy.protect[s], here: policy.restoreHere[s] };
      for (const protect of canProtect(s) ? [false, true] : [false]) {
        const st = stepOf(o, s, protect);
        for (const here of st.destroy && s >= 15 ? [false, true] : [false]) {
          // V = (cost + p·V(next) + d·(loss + V(dest))) / (p + d), 그 자리 복구면 V(dest) = V 자신
          const v = q(s, protect, here);
          if (v < best * (1 - 1e-12)) {
            best = v;
            pick = { protect, here };
          }
        }
      }
      if (pick.protect !== policy.protect[s] || pick.here !== policy.restoreHere[s]) {
        policy.protect[s] = pick.protect;
        policy.restoreHere[s] = pick.here;
        changed = true;
      }
    }
    if (!changed) break;
    values = totalCost(policy);
  }
  const at = (xs: number[]) => xs[o.from - lo];
  const expect: Expect = {
    cost: at(values),
    enhance: at(evaluate(policy, (_, st) => st.cost, () => 0)),
    restore: at(evaluate(policy, () => 0, (s, here) => (here ? restoreMeso(o.level, s) : 0))),
    items: at(evaluate(policy, () => 0, (s, here) => (here ? restoreItems(s) : 1))),
    destroys: at(evaluate(policy, () => 0, () => 1)),
    tries: at(evaluate(policy, () => 1, () => 0)),
  };
  // 비교 표 — 파괴 방지는 그 선택에서 더 싼 복구 방법으로, 복구 방법은 고른 파괴 방지로
  const compare: Compare[] = [];
  for (let s = Math.max(o.from, 15); s < o.to; s++) {
    const destroyable = (protect: boolean) => stepOf(o, s, protect).destroy > 0;
    const bestFor = (protect: boolean) => Math.min(q(s, protect, false), destroyable(protect) ? q(s, protect, true) : Infinity);
    const p = policy.protect[s];
    compare.push({
      star: s,
      protectOn: canProtect(s) ? bestFor(true) : null,
      protectOff: canProtect(s) ? bestFor(false) : null,
      fallback: destroyable(p) ? q(s, p, false) : null,
      here: destroyable(p) ? q(s, p, true) : null,
    });
  }
  return { policy, expect, compare, perStar: Array.from({ length: 30 }, (_, s) => (s >= lo && s < o.to ? values[s - lo] : 0)) };
}

/** 지금 성에서 각 성까지 누적 평균 — 목표마다 따로 최적화 (마지막 줄 = 목표) */
interface Cumulative {
  to: number;
  cost: number;
  destroys: number;
}

export function cumulative(o: Options): Cumulative[] {
  return Array.from({ length: o.to - o.from }, (_, i) => {
    const to = o.from + i + 1;
    const { expect } = exactExpect({ ...o, to });
    return { to, cost: expect.cost, destroys: expect.destroys };
  });
}

export interface SimSummary {
  trials: number;
  mean: number;
  median: number;
  p10: number; // 운이 좋은 10%
  p33: number;
  p66: number;
  p90: number; // 운이 나쁜 10%
  meanRank: number; // 평균보다 싸게 끝난 비율 — 비용 분포가 오른쪽으로 길어 평균은 중앙값보다 위
  quantiles: number[]; // 하위 0~100% 1% 간격 비용(101개) — 확률(x)·비용(y) 그래프용
  meanDestroy: number;
  noDestroy: number; // 한 번도 안 터지고 도달한 비율
  meanTries: number;
  capped: number; // 시도 상한에 걸려 멈춘 횟수
}

const TRY_CAP = 3_000_000;

/** 한 번의 강화 과정을 끝까지 (정해 둔 정책대로) — [비용(노작·복구 포함), 파괴 수, 시도 수, 상한 도달] */
export function runOnce(o: Options, steps: Step[], policy: Policy, random: () => number): [number, number, number, boolean] {
  let star = o.from;
  let cost = 0;
  let destroys = 0;
  let tries = 0;
  while (star < o.to) {
    if (tries >= TRY_CAP) return [cost, destroys, tries, true];
    const st = steps[star];
    cost += st.cost;
    tries++;
    const r = random();
    if (r < st.success) star = nextStar(o, star);
    else if (r < st.success + st.destroy) {
      destroys++;
      if (policy.restoreHere[star]) {
        cost += restoreItems(star) * o.itemPrice + restoreMeso(o.level, star);
        star = restoreStar(star);
      } else {
        cost += o.itemPrice;
        star = DESTROY_FALLBACK;
      }
    }
  }
  return [cost, destroys, tries, false];
}

export function summarize(costs: number[], destroys: number[], tries: number[], capped: number): SimSummary {
  const n = costs.length;
  const sorted = Float64Array.from(costs).sort();
  const at = (q: number) => sorted[Math.min(n - 1, Math.floor(q * n))];
  const mean = costs.reduce((s, x) => s + x, 0) / n;
  return {
    trials: n,
    mean,
    median: at(0.5),
    p10: at(0.1),
    p33: at(0.33),
    p66: at(0.66),
    p90: at(0.9),
    meanRank: costs.filter((c) => c < mean).length / n,
    quantiles: quantiles(sorted),
    meanDestroy: destroys.reduce((s, x) => s + x, 0) / n,
    noDestroy: destroys.filter((d) => d === 0).length / n,
    meanTries: tries.reduce((s, x) => s + x, 0) / n,
    capped,
  };
}
