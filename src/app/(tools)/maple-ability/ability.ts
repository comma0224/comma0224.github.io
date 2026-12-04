// 어빌리티 재설정 확률·비용 — 넥슨 확률형 아이템 "명성치/어빌리티 고급 재설정/서큘레이터"(2026-09-17 반영)
// + 나무위키 "메이플스토리/어빌리티"(옵션 가중치 정수값·비용), 넥슨 게임정보 "어빌리티란?"(고급 재설정 비용). 2026-10-12 확인
// 레전드리 어빌리티에서 재설정하는 경우만 다룸 (고급 재설정은 레전드리에서만 가능)

export type Grade = 0 | 1 | 2; // 에픽 · 유니크 · 레전드리
export const GRADE_NAMES = ["에픽", "유니크", "레전드리"] as const;

export type Method = "advanced" | "normal";
export const METHOD_NAMES: Record<Method, string> = { advanced: "고급 재설정", normal: "일반 재설정" };

/** 잠금 0·1·2개일 때 1회 비용 */
export const COST: Record<Method, { fame: number; meso: number }[]> = {
  advanced: [
    { fame: 20_000, meso: 2_000_000 },
    { fame: 30_000, meso: 6_000_000 },
    { fame: 40_000, meso: 15_000_000 },
  ],
  normal: [
    { fame: 8_000, meso: 0 },
    { fame: 11_000, meso: 0 },
    { fame: 16_000, meso: 0 },
  ],
};

/** 두·세 번째 줄 등급 확률 [에픽, 유니크, 레전드리] — 첫 번째 줄은 레전드리 100% */
export const LOWER_GRADE: Record<Method, number[]> = {
  advanced: [0.83, 0.15, 0.02],
  normal: [0.85, 0.15, 0],
};

/** 수치 6단계 확률 */
const TIER = [0.2, 0.2, 0.2, 0.15, 0.15, 0.1];

/** 옵션 종류 가중치 합 [에픽, 유니크, 레전드리] — 표기 확률 = 가중치 / 합 */
export const WEIGHT_TOTAL = [1079, 1065, 1081];

export interface AbilityOption {
  id: string;
  /** {v} 자리에 수치 */
  name: string;
  /** 가중치 [에픽, 유니크, 레전드리], 0 = 그 등급에 없음 */
  weight: [number, number, number];
  /** 등급별 수치 6단계, null = 그 등급에 없음 */
  values: [number[] | null, number[] | null, number[] | null];
  /** 두 능력치 옵션의 두 번째 수치 */
  sub?: [number[], number[], number[]];
  /** 작을수록 좋은 수치 (일정 레벨마다) */
  lower?: boolean;
  /** 옵션별 기대값 표에 넣는 쓸 만한 옵션 */
  useful?: boolean;
  /** 표에서 쓰는 이름 (공격력·마력처럼 확률이 같은 옵션을 한 줄로) */
  tableName?: string;
  /** 줄임말 (보공·재사용 등) */
  short?: string;
}

const STAT: AbilityOption["values"] = [
  [15, 16, 17, 18, 19, 20],
  [25, 26, 27, 28, 29, 30],
  [35, 36, 37, 38, 39, 40],
];
const STAT_SUB: [number[], number[], number[]] = [
  [8, 8, 9, 9, 10, 10],
  [13, 13, 14, 14, 15, 15],
  [18, 18, 19, 19, 20, 20],
];
const HP: AbilityOption["values"] = [
  [225, 240, 255, 270, 285, 300],
  [375, 390, 405, 420, 435, 450],
  [525, 540, 555, 570, 585, 600],
];
const ATTACK: AbilityOption["values"] = [
  [6, 6, 9, 9, 9, 12],
  [15, 18, 18, 18, 21, 21],
  [27, 27, 27, 30, 30, 30],
];
const SMALL: AbilityOption["values"] = [
  [4, 4, 5, 5, 5, 5],
  [7, 7, 7, 7, 8, 8],
  [9, 9, 10, 10, 10, 10],
];
const PERCENT: AbilityOption["values"] = [null, [5, 6, 7, 8, 9, 10], [15, 16, 17, 18, 19, 20]];
const ONE: AbilityOption["values"] = [null, null, [1, 1, 1, 1, 1, 1]];
const PER_LEVEL: AbilityOption["values"] = [null, null, [16, 14, 14, 12, 12, 10]];
const DROP: AbilityOption["values"] = [
  [8, 8, 9, 9, 10, 10],
  [13, 13, 14, 14, 15, 15],
  [18, 18, 19, 19, 20, 20],
];

const opt = (id: string, name: string, weight: AbilityOption["weight"], values: AbilityOption["values"], extra: Partial<AbilityOption> = {}): AbilityOption => ({
  id, name, weight, values, ...extra,
});

const STATS = ["STR", "DEX", "INT", "LUK"];
const PAIRS = [
  ["STR", "DEX"], ["STR", "INT"], ["STR", "LUK"], ["DEX", "INT"], ["DEX", "LUK"], ["INT", "LUK"],
  ["DEX", "STR"], ["INT", "STR"], ["LUK", "STR"], ["INT", "DEX"], ["LUK", "DEX"], ["LUK", "INT"],
];

/** 고급·일반 재설정에서 나오는 옵션 (점프력·이동속도·방어력은 서큘레이터 전용이라 뺌). 쓸 만한 옵션을 앞에 */
export const OPTIONS: AbilityOption[] = [
  opt("boss", "보스 몬스터 공격 시 데미지 {v}% 증가", [0, 10, 25], PERCENT, { useful: true, short: "보공" }),
  opt("cooldown", "스킬 사용 시 {v}% 확률로 재사용 대기시간이 미적용", [0, 20, 20], PERCENT, { useful: true, short: "재사용" }),
  opt("buff", "버프 스킬의 지속 시간 {v}% 증가", [15, 10, 10], [
    [19, 20, 22, 23, 24, 25],
    [32, 33, 34, 35, 37, 38],
    [44, 45, 47, 48, 49, 50],
  ], { useful: true, short: "벞지" }),
  opt("crit", "크리티컬 확률 {v}% 증가", [10, 5, 5], [
    [5, 6, 7, 8, 9, 10],
    [15, 16, 17, 18, 19, 20],
    [25, 26, 27, 28, 29, 30],
  ], { useful: true, short: "크확" }),
  opt("abnormal", "상태 이상에 걸린 대상 공격 시 데미지 {v}% 증가", [30, 20, 20], SMALL, { useful: true, short: "상추" }),
  opt("passive", "패시브 스킬 레벨 {v} 증가", [0, 0, 8], ONE, { useful: true, short: "패시브" }),
  opt("target", "다수 공격 스킬의 공격 대상 {v} 증가", [0, 0, 8], ONE, { useful: true, short: "다수 공격" }),
  opt("speed", "공격 속도 {v}단계 증가", [0, 0, 5], ONE, { useful: true, short: "공속" }),
  opt("att", "공격력 {v} 증가", [20, 15, 25], ATTACK, { useful: true, short: "공격력", tableName: "공격력·마력 {v} 증가" }),
  opt("matt", "마력 {v} 증가", [20, 15, 25], ATTACK, { short: "마력" }),
  opt("attLevel", "{v}레벨마다 공격력 1 증가", [0, 0, 25], PER_LEVEL, { lower: true, useful: true, short: "렙당 공격력", tableName: "{v}레벨마다 공격력·마력 1 증가" }),
  opt("mattLevel", "{v}레벨마다 마력 1 증가", [0, 0, 25], PER_LEVEL, { lower: true, short: "렙당 마력" }),
  opt("meso", "메소 획득량 {v}% 증가", [30, 20, 20], DROP, { useful: true, short: "메획" }),
  opt("drop", "아이템 드롭률 {v}% 증가", [30, 20, 20], DROP, { useful: true, short: "드롭" }),
  opt("normal", "일반 몬스터 공격 시 데미지 {v}% 증가", [30, 20, 20], SMALL, { useful: true, short: "일몹뎀" }),
  opt("defense", "방어력의 {v}% 만큼 데미지 고정값 증가", [0, 20, 20], [null, [13, 15, 18, 20, 23, 25], [38, 40, 43, 45, 48, 50]]),
  opt("hpRate", "최대 HP {v}% 증가", [0, 20, 20], PERCENT, { short: "HP%" }),
  opt("mpRate", "최대 MP {v}% 증가", [0, 20, 20], PERCENT),
  opt("all", "모든 능력치 {v} 증가", [30, 20, 20], STAT),
  ...STATS.map((s) => opt(s.toLowerCase(), `${s} {v} 증가`, [45, 45, 45], STAT)),
  ...PAIRS.map(([a, b]) => opt(`${a}${b}`.toLowerCase(), `${a} {v} 증가, ${b} {s} 증가`, [42, 40, 35], STAT, { sub: STAT_SUB })),
  opt("hp", "최대 HP {v} 증가", [30, 25, 20], HP),
  opt("mp", "최대 MP {v} 증가", [30, 25, 20], HP),
  ...([["str", "dex"], ["dex", "str"], ["int", "luk"], ["luk", "dex"]] as const).map(([a, b]) =>
    opt(`ap${a}`, `AP를 직접 투자한 ${a.toUpperCase()}의 {v}% 만큼 ${b.toUpperCase()} 증가`, [30, 30, 25], SMALL),
  ),
];

export const OPTION_BY_ID = new Map(OPTIONS.map((o) => [o.id, o]));

/** 옵션 이름 — 수치 없으면 N */
export function optionName(o: AbilityOption, v?: number) {
  const i = v === undefined ? -1 : o.values.flatMap((vs) => vs ?? []).indexOf(v);
  const sub = o.sub && i >= 0 ? o.sub.flat()[i] : undefined;
  return o.name.replace("{v}", v === undefined ? "N" : String(v)).replace("{s}", sub === undefined ? "M" : String(sub));
}

/** 그 옵션에서 고를 수 있는 수치 조건 (좋은 쪽이 뒤) — 등급이 갈리는 첫 수치에 등급 이름 */
export function thresholds(o: AbilityOption): { value: number; grade: Grade }[] {
  const out: { value: number; grade: Grade }[] = [];
  for (const g of [0, 1, 2] as Grade[]) {
    const vs = [...new Set(o.values[g] ?? [])].sort((a, b) => (o.lower ? b - a : a - b));
    for (const value of vs) out.push({ value, grade: g });
  }
  return out;
}

/** 이 등급에서 수치 조건을 넘을 확률 (min null = 수치 상관없음) */
export function hitRate(o: AbilityOption, g: Grade, min: number | null) {
  const vs = o.values[g];
  if (!vs) return 0;
  if (min === null) return 1;
  return vs.reduce((sum, v, i) => sum + ((o.lower ? v <= min : v >= min) ? TIER[i] : 0), 0);
}

/** 잠금 방식 — 고정 X · 첫 줄 고정(2·3번째 줄 돌림) · 한 줄 고정(첫 줄과 아래 한 줄 돌림) · 두 줄 고정 */
export type LockMode = "none" | "first" | "lower" | "two";
export const LOCKS: Record<LockMode, number> = { none: 0, first: 1, lower: 1, two: 2 };

/** 표의 수치 조건 — 아무 수치 · 그 등급 최대치 */
export type ValueGoal = "any" | "max";

function goalHit(o: AbilityOption, g: Grade, goal: ValueGoal) {
  const vs = o.values[g];
  if (!vs) return 0;
  if (goal === "any") return 1;
  return hitRate(o, g, o.lower ? Math.min(...vs) : Math.max(...vs));
}

/** 옵션 종류 확률 (그 등급 줄에서) */
export function optionRate(o: AbilityOption, g: Grade) {
  return o.weight[g] / WEIGHT_TOTAL[g];
}

/**
 * 두·세 번째 줄에 목표 옵션이 grades 등급 중 하나로 나올 확률.
 * 고정 X 는 첫 줄도 돌리므로 첫 줄에 같은 옵션이 나오면 실패, 두 줄을 돌리면 둘 중 어디든 성공.
 * 잠근 옵션이 빠지는 효과는 넣지 않음 (실제보다 아주 조금 낮게 나옴)
 */
export function lowerRate(method: Method, mode: LockMode, o: AbilityOption, grades: Grade[], goal: ValueGoal) {
  const gp = LOWER_GRADE[method];
  const hit = grades.map((g) => [g, goalHit(o, g, goal)] as const);
  const denom = (ex: AbilityOption[], g: Grade) => WEIGHT_TOTAL[g] - ex.reduce((sum, x) => sum + x.weight[g], 0);
  // 아래 한 줄에서 목표가 나올 확률
  const last = (ex: AbilityOption[]) => hit.reduce((sum, [g, h]) => sum + gp[g] * (o.weight[g] / denom(ex, g)) * h, 0);
  // 아래 두 줄 — 앞 줄에 나오거나, 다른 옵션이 나온 뒤 뒷줄에 나옴 (앞 줄에 목표 옵션이 조건 밖으로 나오면 실패)
  const two = (ex: AbilityOption[]) => {
    let total = last(ex);
    for (const g of [0, 1, 2] as Grade[]) {
      if (!gp[g]) continue;
      const d = denom(ex, g);
      for (const x of OPTIONS) {
        if (x === o || !x.weight[g] || ex.includes(x)) continue;
        total += gp[g] * (x.weight[g] / d) * last([...ex, x]);
      }
    }
    return total;
  };
  // 첫 줄(레전드리)을 먼저 돌림
  const afterFirst = (next: (ex: AbilityOption[]) => number) =>
    OPTIONS.reduce((sum, x) => (x === o || !x.weight[2] ? sum : sum + optionRate(x, 2) * next([x])), 0);
  if (mode === "two") return last([]);
  if (mode === "first") return two([]);
  if (mode === "lower") return afterFirst(last);
  return afterFirst(two);
}

/** 첫 줄(늘 레전드리)에 목표가 나올 확률 — 잠금 수와 상관없음 */
export function firstRate(o: AbilityOption, goal: ValueGoal) {
  return optionRate(o, 2) * goalHit(o, 2, goal);
}

/** 기대값 표에 넣는 옵션 */
export const TABLE_OPTIONS = OPTIONS.filter((o) => o.useful);

const normalize = (text: string) =>
  text.replace(/\{[vs]\}/g, "").replace(/[\d\s%]/g, "").replace(/상승/g, "증가").replace(/대기시간이/g, "대기시간");
const BY_TEXT = new Map(OPTIONS.map((o) => [normalize(o.name), o]));

/** 게임(NEXON API) 어빌리티 문장 → 옵션·수치 ("보스 몬스터 공격 시 데미지 16% 증가") */
export function parseAbility(text: string, gradeName: string | null): { option: AbilityOption; grade: Grade; value: number } | null {
  const option = BY_TEXT.get(normalize(text));
  const grade = GRADE_NAMES.indexOf(gradeName as (typeof GRADE_NAMES)[number]);
  const value = Number(text.match(/\d+/)?.[0]);
  if (!option || grade < 0 || !Number.isFinite(value) || !option.values[grade as Grade]) return null;
  return { option, grade: grade as Grade, value };
}
