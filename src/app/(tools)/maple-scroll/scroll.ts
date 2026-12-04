import { quantiles, seeded } from "@/lib/quantiles";
import { solve } from "@/lib/solve";
// 주문의 흔적 강화 기대값 — 나무위키 "주문의 흔적" (2025-04-17 황금 망치 제외·업횟 +1 이후, 2026-10 확인)
// 확률: 기본 15·30·70·100%, 피버 25·45·95%, 손재주 5레벨당 +0.5%p(최대 10), 길드 "강화의 달인" +4%p
// 특별 주문서(주흔): 순백 100% 20,000개 · 이노센트 100% 12,000개 · 아크 이노센트 100% 24,000개. 경매장 순백 10%·5%·이노센트 50% 는 고정 확률

export type Gear = "weapon" | "armor" | "glove" | "accessory" | "heart";
export type Rate = 100 | 70 | 30 | 15;

/** 장비 레벨 → 확률별 필요한 주문의 흔적 개수 */
export const TRACES: Record<Gear, Record<number, Partial<Record<Rate, number>>>> = {
  weapon: {
    100: { 100: 22, 70: 28, 30: 30, 15: 40 }, 110: { 100: 26, 70: 34, 30: 40, 15: 48 }, 120: { 100: 93, 70: 120, 30: 144, 15: 174 },
    130: { 100: 120, 70: 156, 30: 186, 15: 222 }, 140: { 100: 144, 70: 192, 30: 228, 15: 276 }, 150: { 100: 300, 70: 390, 30: 470, 15: 570 },
    160: { 100: 370, 70: 480, 30: 575, 15: 690 }, 200: { 100: 725, 70: 940, 30: 1125, 15: 1350 },
  },
  armor: {
    100: { 100: 13, 70: 17, 30: 20, 15: 24 }, 110: { 100: 16, 70: 20, 30: 24, 15: 29 }, 120: { 100: 57, 70: 72, 30: 87, 15: 104 },
    130: { 100: 72, 70: 93, 30: 114, 15: 133 }, 140: { 100: 90, 70: 117, 30: 138, 15: 166 }, 150: { 100: 185, 70: 240, 30: 290, 15: 342 },
    160: { 100: 220, 70: 285, 30: 345, 15: 414 }, 200: { 100: 435, 70: 565, 30: 675, 15: 910 }, 250: { 100: 850, 70: 1100, 30: 1325, 15: 1560 },
  },
  glove: {
    100: { 100: 17, 70: 23, 30: 27, 15: 32 }, 110: { 100: 20, 70: 27, 30: 33, 15: 38 }, 120: { 100: 75, 70: 96, 30: 117, 15: 139 },
    130: { 100: 96, 70: 123, 30: 150, 15: 178 }, 140: { 100: 120, 70: 156, 30: 186, 15: 221 }, 150: { 100: 245, 70: 320, 30: 380, 15: 456 },
    160: { 100: 295, 70: 385, 30: 460, 15: 550 }, 200: { 100: 580, 70: 750, 30: 900, 15: 1080 }, 250: { 100: 1135, 70: 1475, 30: 1770, 15: 2080 },
  },
  accessory: {
    100: { 100: 18, 70: 24, 30: 28 }, 110: { 100: 22, 70: 28, 30: 34 }, 120: { 100: 57, 70: 72, 30: 87 }, 130: { 100: 100, 70: 130, 30: 155 },
    140: { 100: 125, 70: 160, 30: 195 }, 160: { 100: 185, 70: 240, 30: 285 }, 200: { 100: 360, 70: 470, 30: 560 },
  },
  heart: { 100: { 100: 36, 70: 47, 30: 56 }, 130: { 100: 200, 70: 260, 30: 310 }, 200: { 100: 725, 70: 940, 30: 1125 } },
};

const FEVER: Record<Rate, number> = { 100: 100, 70: 95, 30: 45, 15: 25 };
export const WHITE_TRACES = 20_000;
export const INNOCENT_TRACES = { innocent: 12_000, ark: 24_000 } as const;

export interface ScrollInput {
  gear: Gear;
  level: number;
  rate: Rate;
  slots: number; // 총 업그레이드 가능 횟수
  goal: number; // 목표 성공 횟수
  /** 지금 상태 — 성공 횟수·남은 업횟 */
  done: number;
  left: number;
  dexterity: number; // 손재주 레벨 0~100
  guild: boolean; // 강화의 달인 +4%p
  fearless: boolean; // 실패를 두려워하지 않는 — 4% 확률로 실패해도 업횟 유지
  fever: boolean;
  traceHalf: boolean; // 썬데이 주흔 반값
  tracePrice: number; // 주문의 흔적 1개 메소
  innocent: "innocent" | "ark";
  /** 경매장 주문서 1장 메소 (없으면 안 씀) */
  white10: number | null;
  white5: number | null;
  innocent50: number | null;
}

/** 실제 성공 확률 (0~1) */
export function successRate(i: ScrollInput) {
  const base = i.fever ? FEVER[i.rate] : i.rate;
  const bonus = Math.floor(Math.min(100, Math.max(0, i.dexterity)) / 5) * 0.5 + (i.guild ? 4 : 0);
  return Math.min(100, base + bonus) / 100;
}

export type ActionKind = "scroll" | "white100" | "white10" | "white5" | "innocent" | "innocent50";
export const ACTION_NAMES: Record<ActionKind, string> = {
  scroll: "작", white100: "순백 100%", white10: "순백 10%", white5: "순백 5%", innocent: "이노센트", innocent50: "이노 50%",
};

interface Move {
  kind: ActionKind;
  cost: number; // 메소
  traces: number;
  out: { r: number; k: number; p: number }[];
}

interface ScrollResult {
  meso: number;
  traces: number;
  scrolls: number;
  uses: Record<ActionKind, number>;
  /** policy[k][r] — 성공 k·남은 업횟 r 에서 할 일 (닿을 수 없는 칸은 null) */
  policy: (ActionKind | null)[][];
  /** values[k][r] — 그 상태부터 남은 평균 메소 */
  values: (number | null)[][];
  /** 같은 정책으로 SIM_RUNS 번 끝까지 해 본 하위 0~100% 메소·흔적(확률·비용 그래프) */
  dist: { meso: number[]; traces: number[] };
}

const SIM_RUNS = 3000;

/** 상태(성공 k, 남은 업횟 r)마다 작·순백·이노센트 중 평균 메소가 가장 적은 행동을 정책 반복으로 고름 */
export function solveScroll(i: ScrollInput): ScrollResult | null {
  const U = i.slots;
  const T = Math.min(i.goal, U);
  const p = successRate(i);
  // 썬데이 주흔 반값은 작뿐 아니라 순백 100%·이노센트·아크 이노센트 주흔 값에도 — 사용자 확인 2026-10-22
  const half = i.traceHalf ? 0.5 : 1;
  const traceCost = (n: number) => n * half * i.tracePrice;
  const scrollTraces = TRACES[i.gear][i.level]?.[i.rate];
  if (!scrollTraces || U <= 0 || T <= 0) return null;
  const keep = i.fearless ? 0.04 : 0;

  // 상태: 0 ≤ k < T, 0 ≤ r ≤ U − k
  const states: { k: number; r: number }[] = [];
  for (let k = 0; k < T; k++) for (let r = 0; r <= U - k; r++) states.push({ k, r });
  const index = new Map(states.map((s, n) => [`${s.k},${s.r}`, n]));
  const idx = (k: number, r: number) => (k >= T ? -1 : index.get(`${k},${r}`)!);

  const movesOf = ({ k, r }: { k: number; r: number }): Move[] => {
    const out: Move[] = [];
    const failed = U - r - k;
    if (r > 0) {
      out.push({
        kind: "scroll",
        cost: traceCost(scrollTraces),
        traces: scrollTraces * half,
        out: [{ k: k + 1, r: r - 1, p }, { k, r: r - 1, p: (1 - p) * (1 - keep) }, { k, r, p: (1 - p) * keep }],
      });
    }
    if (failed > 0) {
      out.push({ kind: "white100", cost: traceCost(WHITE_TRACES), traces: WHITE_TRACES * half, out: [{ k, r: r + 1, p: 1 }] });
      if (i.white10) out.push({ kind: "white10", cost: i.white10, traces: 0, out: [{ k, r: r + 1, p: 0.1 }, { k, r, p: 0.9 }] });
      if (i.white5) out.push({ kind: "white5", cost: i.white5, traces: 0, out: [{ k, r: r + 1, p: 0.05 }, { k, r, p: 0.95 }] });
    }
    if (k > 0 || failed > 0) {
      const n = INNOCENT_TRACES[i.innocent];
      out.push({ kind: "innocent", cost: traceCost(n), traces: n * half, out: [{ k: 0, r: U, p: 1 }] });
      if (i.innocent50) out.push({ kind: "innocent50", cost: i.innocent50, traces: 0, out: [{ k: 0, r: U, p: 0.5 }, { k, r, p: 0.5 }] });
    }
    return out;
  };
  const moves = states.map(movesOf);

  const evaluate = (policy: number[], per: (m: Move) => number) => {
    const n = states.length;
    const a = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
    states.forEach((_, s) => {
      const m = moves[s][policy[s]];
      a[s][s] += 1;
      a[s][n] = per(m);
      for (const o of m.out) {
        const j = idx(o.k, o.r);
        if (j >= 0) a[s][j] -= o.p;
      }
    });
    return solve(a);
  };

  // 처음 정책: 작할 수 있으면 작, 업횟이 없으면 순백 100% — 늘 끝나는 정책
  let policy = moves.map((ms) => Math.max(0, ms.findIndex((m) => m.kind === "scroll" || m.kind === "white100")));
  let values = evaluate(policy, (m) => m.cost);
  for (let round = 0; round < 100; round++) {
    let changed = false;
    policy = moves.map((ms, s) => {
      let best = policy[s];
      let bestValue = values[s];
      ms.forEach((m, mi) => {
        let self = 0;
        let rest = m.cost;
        for (const o of m.out) {
          const j = idx(o.k, o.r);
          if (j === s) self += o.p;
          else if (j >= 0) rest += o.p * values[j];
        }
        const v = self < 1 ? rest / (1 - self) : Infinity;
        if (v < bestValue * (1 - 1e-12)) {
          bestValue = v;
          best = mi;
        }
      });
      if (best !== policy[s]) changed = true;
      return best;
    });
    if (!changed) break;
    values = evaluate(policy, (m) => m.cost);
  }

  const start = idx(Math.min(i.done, T), Math.min(i.left, U - Math.min(i.done, T)));
  const zeroUses = { scroll: 0, white100: 0, white10: 0, white5: 0, innocent: 0, innocent50: 0 };
  if (start < 0) return { meso: 0, traces: 0, scrolls: 0, uses: zeroUses, policy: [], values: [], dist: { meso: [], traces: [] } };
  const uses = { ...zeroUses };
  for (const kind of Object.keys(uses) as ActionKind[]) uses[kind] = evaluate(policy, (m) => (m.kind === kind ? 1 : 0))[start];

  // 분포 — 정해진 정책대로 끝까지(같은 입력이면 같은 결과가 나오는 난수)
  const rand = seeded(SIM_RUNS);
  const simMeso = new Float64Array(SIM_RUNS);
  const simTraces = new Float64Array(SIM_RUNS);
  for (let run = 0; run < SIM_RUNS; run++) {
    let s = start;
    for (let step = 0; s >= 0 && step < 100_000; step++) {
      const m = moves[s][policy[s]];
      simMeso[run] += m.cost;
      simTraces[run] += m.traces;
      let r = rand();
      let next = m.out[m.out.length - 1];
      for (const o of m.out) {
        if (r < o.p) {
          next = o;
          break;
        }
        r -= o.p;
      }
      s = idx(next.k, next.r);
    }
  }

  // 처음 상태에서 닿을 수 있는 칸만 표에
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const s = queue.shift()!;
    for (const o of moves[s][policy[s]].out) {
      const j = idx(o.k, o.r);
      if (o.p > 0 && j >= 0 && !seen.has(j)) {
        seen.add(j);
        queue.push(j);
      }
    }
  }
  const grid = <T,>(f: (s: number) => T) =>
    Array.from({ length: T }, (_, k) => Array.from({ length: U + 1 }, (_, r) => {
      const s = index.get(`${k},${r}`);
      return s !== undefined && seen.has(s) ? f(s) : null;
    }));

  return {
    meso: values[start],
    traces: evaluate(policy, (m) => m.traces)[start],
    scrolls: uses.scroll,
    uses,
    policy: grid((s) => moves[s][policy[s]].kind),
    values: grid((s) => values[s]),
    dist: { meso: quantiles(simMeso), traces: quantiles(simTraces) },
  };
}

