// 어빌리티 완성 전략 — 지금 어빌리티에서 목표(순서 무관, 3개까지)를 모두 갖출 때까지 평균 비용이 가장 적은 행동을 찾음
// 상태 = 줄마다 [없음 | 목표 t 달성 | 목표 t 옵션은 있지만 수치 미달(심서큘로 채울 수 있는 레전드리)].
// 행동 = 목표가 있는 줄 중 0~2줄 잠그고 재설정, 또는 심서큘(수치만 다시). 고급 재설정·심서큘은 새 결과를 적용할지 고를 수 있음
// 상태마다 다음 상태 확률을 정확히 펼치고 정책 반복(policy iteration)으로 평균 비용 최소 정책을 구함
import { type AbilityOption, COST, type Grade, hitRate, LOWER_GRADE, type Method, OPTIONS, WEIGHT_TOTAL } from "./ability";
import { quantiles, seeded } from "@/lib/quantiles";
import { solve } from "@/lib/solve";

/** 명예의 훈장 1개 = 명성치 5,000 */
export const FAME_PER_MEDAL = 5000;

export interface Target {
  option: AbilityOption;
  /** 최소 수치 (null = 수치 상관없음) */
  min: number | null;
}

/** 지금 어빌리티 한 줄 */
interface CurrentLine {
  option: AbilityOption | null;
  grade: Grade | null;
  value: number | null;
}

interface PlanInput {
  method: Method;
  targets: Target[];
  current: CurrentLine[];
  /** 명성치 비율 (반값 이벤트 0.5) */
  fameRate: number;
  /** 훈장 1개 메소 — 있으면 명성치를 메소로 환산해 총 메소를 최소화 */
  medal: number | null;
  /** 심서큘 1개 메소 — 고급 + 훈장 가격이 있을 때만 사용 */
  abyss: number | null;
  /** 끝까지 잠가 두는 줄 (0부터, 목표가 있을 때) */
  keep?: number[];
  /** 분포(dist)도 — 화면 결과 하나만(단계별 계산은 여러 번 불러 뺌) */
  sim?: boolean;
}

/** 줄 상태: -1 없음, t*2+1 목표 t 달성, t*2 목표 t 수치 미달 */
type Config = number[];
const keyOf = (c: Config) => c.join(",");
const NONE = -1;
const full = (t: number) => t * 2 + 1;
const short = (t: number) => t * 2;
const targetOf = (s: number) => (s < 0 ? -1 : s >> 1);
const isFull = (s: number) => s >= 0 && (s & 1) === 1;

interface Action {
  /** 잠그는 줄 (0부터) */
  lock: number[];
  /** 심서큘 사용 */
  abyss: boolean;
}

export interface PlanStep {
  config: { line: number; option: AbilityOption; done: boolean }[];
  action: Action;
  /** 여기서부터 남은 평균 비용 (단위는 Plan.unit) */
  value: number;
}

export interface Plan {
  /** "meso" = 훈장 가격으로 환산한 총 메소, "fame" = 명성치 */
  unit: "meso" | "fame";
  total: number;
  fame: number;
  meso: number;
  tries: number;
  abyss: number;
  /** 지금 상태의 할 일 (이미 완성이면 null) */
  now: PlanStep | null;
  /** 지금 상태에서 닿을 수 있는 상태별 할 일 */
  steps: PlanStep[];
  /** 같은 정책으로 끝까지 해 본 하위 0~100% 비용(단위는 unit — 확률·비용 그래프, sim 일 때만 — 아니면 빈 배열) */
  dist: number[];
}

const SIM_RUNS = 2000;

/** 목표 등급 — 최소 수치가 처음 나오는 등급 (수치 상관없음이면 가장 낮은 등급) */
function targetGrade(t: Target): Grade {
  for (const g of [0, 1, 2] as Grade[]) {
    const vs = t.option.values[g];
    if (!vs) continue;
    if (t.min === null) return g;
    if (vs.some((v) => (t.option.lower ? v <= t.min! : v >= t.min!))) return g;
  }
  return 2;
}

export function bestPlan(input: PlanInput): Plan | null {
  const { method, targets, fameRate, medal } = input;
  if (targets.length === 0) return null;
  const gradesOf = (line: number) => (line === 0 ? [0, 0, 1] : LOWER_GRADE[method]);
  const tGrade = targets.map(targetGrade);
  const choose = method === "advanced";
  const abyssPrice = choose && medal !== null && input.abyss !== null ? input.abyss : null;
  // 수치 미달 상태는 심서큘로 채울 수 있는 레전드리 목표만 따로 기억 (그 밖엔 "없음"과 같음)
  const canShort = (t: number) => abyssPrice !== null && tGrade[t] === 2 && hitRate(targets[t].option, 2, targets[t].min) < 1;

  const u = medal !== null ? medal / FAME_PER_MEDAL : null;
  const cost = COST[method].map((c) => ({ fame: c.fame * fameRate, meso: c.meso }));
  const unit: Plan["unit"] = u !== null ? "meso" : "fame";

  // 모든 상태
  const configs: Config[] = [];
  const build = (c: Config) => {
    if (c.length === 3) return void configs.push(c);
    build([...c, NONE]);
    targets.forEach((_, t) => {
      if (c.some((s) => targetOf(s) === t)) return;
      build([...c, full(t)]);
      if (canShort(t)) build([...c, short(t)]);
    });
  };
  build([]);
  const done = (c: Config) => targets.every((_, t) => c.some((s) => s === full(t)));
  const live = configs.filter((c) => !done(c));
  const index = new Map(live.map((c, i) => [keyOf(c), i]));

  const denom = (ex: AbilityOption[], g: Grade) => WEIGHT_TOTAL[g] - ex.reduce((s, x) => s + x.weight[g], 0);
  // 목표 t 가 등급 g 로 나왔을 때 [달성, 미달 상태] 확률 (나머지는 "없음")
  const split = (t: number, g: Grade): [number, number] => {
    const h = hitRate(targets[t].option, g, targets[t].min);
    return [h, canShort(t) && g === 2 ? 1 - h : 0];
  };

  // 잠근 줄을 두고 나머지를 돌린 결과 확률 — 잠근 줄 내용이 같으면 결과도 같아서 기억
  const memo = new Map<string, Map<string, number>>();
  const roll = (c: Config, lock: number[]) => {
    const base = c.map((s, k) => (lock.includes(k) ? s : NONE));
    const cached = memo.get(keyOf(base));
    if (cached) return cached;
    const result = new Map<string, number>();
    memo.set(keyOf(base), result);
    const rolled = [0, 1, 2].filter((k) => !lock.includes(k));
    const add = (cfg: Config, p: number) => {
      if (p > 0) result.set(keyOf(cfg), (result.get(keyOf(cfg)) ?? 0) + p);
    };
    const put = (cfg: Config, k: number, s: number) => {
      const next = [...cfg];
      next[k] = s;
      return next;
    };
    const walk = (r: number, ex: AbilityOption[], cfg: Config, p: number) => {
      const k = rolled[r];
      const gp = gradesOf(k);
      const open = targets.map((_, t) => t).filter((t) => !ex.includes(targets[t].option));
      if (r === rolled.length - 1) {
        // 마지막 줄 — 목표별 확률만 더하고 나머지는 "없음"
        let used = 0;
        for (const t of open) {
          const o = targets[t].option;
          for (const g of [0, 1, 2] as Grade[]) {
            if (!gp[g] || !o.weight[g]) continue;
            const q = gp[g] * (o.weight[g] / denom(ex, g));
            const [h, s] = split(t, g);
            add(put(cfg, k, full(t)), p * q * h);
            add(put(cfg, k, short(t)), p * q * s);
            used += q * (h + s);
          }
        }
        add(cfg, p * (1 - used));
        return;
      }
      for (const g of [0, 1, 2] as Grade[]) {
        if (!gp[g]) continue;
        const d = denom(ex, g);
        for (const o of OPTIONS) {
          if (!o.weight[g] || ex.includes(o)) continue;
          const q = p * gp[g] * (o.weight[g] / d);
          const next = [...ex, o];
          const t = open.find((x) => targets[x].option === o);
          if (t === undefined) {
            walk(r + 1, next, cfg, q);
            continue;
          }
          const [h, s] = split(t, g);
          if (h) walk(r + 1, next, put(cfg, k, full(t)), q * h);
          if (s) walk(r + 1, next, put(cfg, k, short(t)), q * s);
          if (h + s < 1) walk(r + 1, next, cfg, q * (1 - h - s));
        }
      }
    };
    walk(0, lock.map((k) => targets[targetOf(c[k])].option), base, 1);
    return result;
  };

  // 심서큘 — 목표가 있는 줄의 수치만 다시 (등급·옵션 그대로, 목표 등급 기준)
  const abyssRoll = (c: Config) => {
    const result = new Map<string, number>();
    const lines = [0, 1, 2].filter((k) => c[k] >= 0);
    const go = (i: number, cfg: Config, p: number) => {
      if (i === lines.length) return void result.set(keyOf(cfg), (result.get(keyOf(cfg)) ?? 0) + p);
      const k = lines[i];
      const t = targetOf(c[k]);
      const h = hitRate(targets[t].option, tGrade[t], targets[t].min);
      if (h > 0) go(i + 1, cfg.map((s, j) => (j === k ? full(t) : s)), p * h);
      if (h < 1) go(i + 1, cfg.map((s, j) => (j === k ? short(t) : s)), p * (1 - h));
    };
    go(0, c, 1);
    return result;
  };

  interface Move { action: Action; locks: number; next: Map<string, number> }
  const keep = input.keep ?? [];
  const moves: Move[][] = live.map((c) => {
    const filled = [0, 1, 2].filter((k) => c[k] >= 0);
    const out: Move[] = [];
    // 지키는 줄은 늘 잠금 — 첫 행동(가장 작은 mask)이 지키는 줄만 잠근 것이라 처음 정책도 끝에 닿음
    for (let mask = 0; mask < 1 << filled.length; mask++) {
      const lock = filled.filter((_, j) => mask & (1 << j));
      if (keep.some((k) => c[k] >= 0 && !lock.includes(k))) continue;
      if (lock.length <= 2) out.push({ action: { lock, abyss: false }, locks: lock.length, next: roll(c, lock) });
    }
    if (abyssPrice !== null && c.some((s) => s >= 0 && !isFull(s))) {
      out.push({ action: { lock: [], abyss: true }, locks: 0, next: abyssRoll(c) });
    }
    return out;
  });
  // 끝에 닿을 수 있는 상태 — 나올 수 없는 목표(일반 재설정의 2·3번째 줄 레전드리 등)는 연립방정식이 무한 대신 아주 큰 수를 내서 미리 거름
  const reach = new Array<boolean>(live.length).fill(false);
  for (let grew = true; grew; ) {
    grew = false;
    live.forEach((_, i) => {
      if (reach[i]) return;
      const ok = moves[i].some((m) => [...m.next].some(([key, p]) => {
        const j = index.get(key);
        return p > 0 && (j === undefined || reach[j]);
      }));
      if (ok) reach[i] = grew = true;
    });
  }
  const costOf = (m: Move) =>
    m.action.abyss ? abyssPrice! : u !== null ? cost[m.locks].fame * u + cost[m.locks].meso : cost[m.locks].fame;

  interface Choice { act: number; accept: Set<string> | null }
  const accepted = (ch: Choice, key: string) => !ch.accept || ch.accept.has(key);

  // 정책 고정 → (I − P)X = b 를 풂. 적용하지 않은 결과는 제자리
  const evaluate = (policy: Choice[], per: (m: Move) => number) => {
    const n = live.length;
    const a = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
    live.forEach((_, i) => {
      const m = moves[i][policy[i].act];
      a[i][i] += 1;
      a[i][n] = per(m);
      for (const [key, p] of m.next) {
        const j = index.get(key);
        if (j !== undefined) a[i][accepted(policy[i], key) ? j : i] -= p;
      }
    });
    return solve(a);
  };

  // 행동 하나의 평균 비용 — 남은 평균이 낮은 결과부터, 지금 값보다 낮아질 때만 적용 (일반 재설정은 모두 적용)
  const valueOf = (i: number, ai: number, values: number[]) => {
    const m = moves[i][ai];
    const pick = choose || m.action.abyss;
    const outs = [...m.next]
      .filter(([key]) => index.get(key) !== i)
      .map(([key, p]) => ({ key, p, v: index.has(key) ? values[index.get(key)!] : 0 }))
      .sort((x, y) => x.v - y.v);
    let num = costOf(m);
    let den = 0;
    const accept = new Set<string>();
    for (const x of outs) {
      if (pick && den > 0 && x.v >= num / den) break;
      num += x.p * x.v;
      den += x.p;
      accept.add(x.key);
    }
    return { v: den > 0 ? num / den : Infinity, accept: pick ? accept : null };
  };

  // 처음 정책: 아무것도 안 잠그고(지키는 줄만 잠그고) 새 결과는 모두 적용 — 늘 끝에 닿는 정책이라 이후 개선도 끝에 닿음
  let policy: Choice[] = moves.map(() => ({ act: 0, accept: null }));
  let values = evaluate(policy, costOf);
  for (let round = 0; round < 100; round++) {
    let changed = false;
    policy = moves.map((ms, i) => {
      const now = valueOf(i, policy[i].act, values);
      let best: Choice = { act: policy[i].act, accept: now.accept };
      let bestValue = now.v;
      ms.forEach((_, ai) => {
        const r = valueOf(i, ai, values);
        if (r.v < bestValue * (1 - 1e-11)) {
          bestValue = r.v;
          best = { act: ai, accept: r.accept };
        }
      });
      if (best.act !== policy[i].act || !sameSet(best.accept, policy[i].accept)) changed = true;
      return best;
    });
    values = evaluate(policy, costOf);
    if (!changed) break;
  }

  // 지금 상태
  const start = currentConfig(input.current, targets, canShort);
  const si = index.get(keyOf(start));
  if (si === undefined) return { unit, total: 0, fame: 0, meso: 0, tries: 0, abyss: 0, now: null, steps: [], dist: [] }; // 이미 완성
  if (!reach[si] || !Number.isFinite(values[si])) return null;
  const fame = evaluate(policy, (m) => (m.action.abyss ? 0 : cost[m.locks].fame));
  const meso = evaluate(policy, (m) => (m.action.abyss ? 0 : cost[m.locks].meso));
  const tries = evaluate(policy, (m) => (m.action.abyss ? 0 : 1));
  const abyss = evaluate(policy, (m) => (m.action.abyss ? 1 : 0));

  // 분포 — 정해진 정책대로 끝까지(같은 입력이면 같은 결과). 상태마다 고른 행동의 결과를 누적 확률 줄로(적용 안 하는 결과는 제자리, 끝 = -1)
  const pick = live.map((_, i) => {
    const m = moves[i][policy[i].act];
    let acc = 0;
    const cum: number[] = [];
    const to: number[] = [];
    for (const [key, p] of m.next) {
      acc += p;
      cum.push(acc);
      to.push(accepted(policy[i], key) ? (index.get(key) ?? -1) : i);
    }
    return { cost: costOf(m), cum, to };
  });
  const rand = seeded(SIM_RUNS);
  const sim = new Float64Array(SIM_RUNS);
  for (let run = 0; input.sim && run < SIM_RUNS; run++) {
    let i = si;
    for (let step = 0; i >= 0 && step < 1_000_000; step++) {
      const { cost: c, cum, to } = pick[i];
      sim[run] += c;
      const r = rand() * cum[cum.length - 1];
      let j = 0;
      while (j < cum.length - 1 && r >= cum[j]) j++;
      i = to[j];
    }
  }

  const stepOf = (i: number): PlanStep => ({
    config: live[i].flatMap((s, k) => (s >= 0 ? [{ line: k, option: targets[targetOf(s)].option, done: isFull(s) }] : [])),
    action: moves[i][policy[i].act].action,
    value: values[i],
  });
  const seen = new Set<number>([si]);
  const queue = [si];
  while (queue.length) {
    const i = queue.shift()!;
    for (const [key, p] of moves[i][policy[i].act].next) {
      const j = index.get(key);
      if (p > 0 && j !== undefined && !seen.has(j) && accepted(policy[i], key)) {
        seen.add(j);
        queue.push(j);
      }
    }
  }

  return {
    unit,
    total: values[si],
    fame: fame[si],
    meso: meso[si],
    tries: tries[si],
    abyss: abyss[si],
    now: stepOf(si),
    steps: [...seen].sort((x, y) => values[y] - values[x]).map(stepOf),
    dist: input.sim ? quantiles(sim) : [],
  };
}

/** 목표를 갖춘 한 줄 (그 목표 등급의 수치) */
function heldLine(t: Target): CurrentLine {
  const g = targetGrade(t);
  return { option: t.option, grade: g, value: t.min ?? t.option.values[g]![0] };
}
const EMPTY_LINE: CurrentLine = { option: null, grade: null, value: null };

export interface StageValue {
  option: AbilityOption;
  /** 그 줄을 끝까지 잠가 둘 때 */
  kept: Plan | null;
  /** 풀어도 되는 가장 싼 방법의 평균 (kept 보다 싸면 표시) */
  free: number | null;
}

export interface Stages {
  /** 아무 목표도 없을 때 */
  start: Plan | null;
  /** 2번째 줄에 목표 하나가 있을 때 (3번째 줄도 같음) */
  one: StageValue[];
  /** 2·3번째 줄에 나머지 목표가 있고 첫 줄만 남았을 때 (목표 3개일 때만) */
  last: StageValue[];
}

/** 단계별 기대값 — 처음부터 · 2·3번째 줄에 하나 · 첫 줄만 남음 */
export function stagePlans(input: Omit<PlanInput, "current" | "keep">): Stages {
  const { targets, method } = input;
  const run = (current: CurrentLine[], keep?: number[]) => bestPlan({ ...input, current, keep });
  const stage = (t: number, current: CurrentLine[], keep: number[]): StageValue => {
    const kept = run(current, keep);
    return { option: targets[t].option, kept, free: kept ? (run(current)?.total ?? null) : null };
  };
  // 두·세 번째 줄에 그 목표 등급이 나올 수 있어야 함 (일반 재설정은 레전드리 X)
  const lowerOk = (t: Target) => LOWER_GRADE[method][targetGrade(t)] > 0;
  const one = targets.length < 2 ? [] : targets.flatMap((t, i) => (lowerOk(t) ? [stage(i, [EMPTY_LINE, heldLine(t), EMPTY_LINE], [1])] : []));
  const last =
    targets.length < 3
      ? []
      : targets.flatMap((_, i) => {
          const rest = targets.filter((_, j) => j !== i);
          if (!rest.every(lowerOk)) return [];
          return [stage(i, [EMPTY_LINE, heldLine(rest[0]), heldLine(rest[1])], [1, 2])];
        });
  return { start: run([EMPTY_LINE, EMPTY_LINE, EMPTY_LINE]), one, last };
}

/** 지금 어빌리티 → 상태 */
function currentConfig(current: CurrentLine[], targets: Target[], canShort: (t: number) => boolean): Config {
  const used = new Set<number>();
  return current.map((line) => {
    if (!line.option || line.grade === null || line.value === null) return NONE;
    const t = targets.findIndex((x) => x.option === line.option);
    if (t < 0 || used.has(t) || !line.option.values[line.grade]) return NONE;
    used.add(t);
    const { min, option } = targets[t];
    const ok = min === null || (option.lower ? line.value <= min : line.value >= min);
    if (ok) return full(t);
    return line.grade === 2 && canShort(t) ? short(t) : NONE;
  });
}

function sameSet(a: Set<string> | null, b: Set<string> | null) {
  if (!a || !b) return a === b;
  return a.size === b.size && [...a].every((x) => b.has(x));
}

