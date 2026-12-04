// 추가옵션(환생의 불꽃) 기대값 — 넥슨 확률형 아이템 안내 "추가 옵션" (2026-10-12 확인)
// 단계 확률은 불꽃별, 보스 장비는 단계 +2(3~7단계)·4줄 고정, 일반 장비는 1~5단계·옵션 1~4개(40·40·16·4%).
// 옵션 종류는 장비 분류별 목록에서 겹치지 않게 같은 확률로 고름. 수치 식(나무위키): 단일 스탯 (⌊L/20⌋+1)×단계, 두 스탯 (⌊L/40⌋+1)×단계,
// 최대 HP L×3×단계, 공·마(무기 제외)·올스탯%·데미지% 단계, 보공% 단계×2. 무기 공·마는 기본 공격력에 따라 달라 "N추"(보스 7단계=1추)로만 셈

export type Flame = "powerful" | "black" | "abyss";
export const FLAME_NAMES: Record<Flame, string> = {
  powerful: "강력한·타오르는 환생의 불꽃",
  black: "검은·영원한 환생의 불꽃 / 추가옵션 재설정(메소)",
  abyss: "심연의 환생의 불꽃",
};
/** 1~5단계 확률 */
const STAGE: Record<Flame, number[]> = {
  powerful: [0.2, 0.3, 0.36, 0.14, 0],
  black: [0, 0.29, 0.45, 0.25, 0.01],
  abyss: [0, 0, 0.63, 0.34, 0.03],
};
const LINE_COUNT = [0.4, 0.4, 0.16, 0.04]; // 일반 장비 옵션 1~4개

export type Stat = "STR" | "DEX" | "INT" | "LUK";
export const STATS: Stat[] = ["STR", "DEX", "INT", "LUK"];
const PAIRS: [Stat, Stat][] = [["STR", "DEX"], ["STR", "INT"], ["STR", "LUK"], ["DEX", "INT"], ["DEX", "LUK"], ["INT", "LUK"]];

/** 옵션 종류 — 무기와 그 외 장비 (19종씩) */
export type OptionId = Stat | `${Stat}+${Stat}` | "HP" | "MP" | "level" | "def" | "att" | "matt" | "boss" | "dmg" | "all" | "speed" | "jump";
export function optionList(weapon: boolean): OptionId[] {
  const base: OptionId[] = [...STATS, ...PAIRS.map(([a, b]) => `${a}+${b}` as OptionId), "HP", "MP", "level", "def", "att", "matt"];
  return weapon ? [...base, "boss", "dmg", "all"] : [...base, "speed", "jump", "all"];
}

/** 단계별 수치 */
export function optionValue(id: OptionId, level: number, stage: number): number {
  if (STATS.includes(id as Stat)) return (Math.floor(level / 20) + 1) * stage;
  if (id.includes("+")) return (Math.floor(level / 40) + 1) * stage;
  if (id === "HP" || id === "MP") return level * 3 * stage;
  if (id === "boss") return stage * 2;
  return stage; // att·matt(무기 제외)·all%·dmg%
}

/** 줄 단계 분포 [단계, 확률] — 보스 장비는 +2 */
function stages(flame: Flame, boss: boolean): [number, number][] {
  return STAGE[flame].map((p, i) => [i + 1 + (boss ? 2 : 0), p] as [number, number]).filter(([, p]) => p > 0);
}

/** 겹치지 않게 옵션 n개 고르는 모든 경우 (같은 확률) */
function combos<T>(list: T[], n: number): T[][] {
  if (n === 0) return [[]];
  if (list.length < n) return [];
  const [head, ...rest] = list;
  return [...combos(rest, n - 1).map((c) => [head, ...c]), ...combos(rest, n)];
}

/** 줄 수 분포 */
const lineCounts = (boss: boolean): [number, number][] => (boss ? [[4, 1]] : LINE_COUNT.map((p, i) => [i + 1, p]));

/**
 * 한 번 불꽃을 써서 성공할 확률 — 줄마다 (옵션, 단계) 를 점수로 바꿔 더한 값이 test 를 만족하는지.
 * score(id, stage) 가 0 인 옵션은 하나로 묶어 셈을 줄임
 */
export function successRate(weapon: boolean, boss: boolean, flame: Flame, test: (lines: { id: OptionId; stage: number }[]) => boolean, relevant: OptionId[]) {
  const all = optionList(weapon);
  const rel = all.filter((id) => relevant.includes(id));
  const otherCount = all.length - rel.length;
  const st = stages(flame, boss);
  let total = 0;
  for (const [n, pn] of lineCounts(boss)) {
    const totalCombos = choose(all.length, n);
    // 관련 옵션 k개 + 그 밖 n−k개
    for (let k = 0; k <= Math.min(n, rel.length); k++) {
      const ways = choose(otherCount, n - k);
      if (!ways) continue;
      for (const picked of combos(rel, k)) {
        // 단계 조합
        let p = 0;
        const go = (i: number, lines: { id: OptionId; stage: number }[], q: number) => {
          if (i === picked.length) {
            if (test(lines)) p += q;
            return;
          }
          for (const [s, ps] of st) go(i + 1, [...lines, { id: picked[i], stage: s }], q * ps);
        };
        go(0, [], 1);
        total += pn * (ways / totalCombos) * p;
      }
    }
  }
  return total;
}

/**
 * 한 번 불꽃을 써서 나오는 점수 분포 — score(줄 점수 합) → 확률. relevant 밖의 옵션은 점수 0 으로 하나로 묶어 셈
 */
export function scoreDist(weapon: boolean, boss: boolean, flame: Flame, score: (id: OptionId, stage: number) => number, relevant: OptionId[]) {
  const all = optionList(weapon);
  const rel = all.filter((id) => relevant.includes(id));
  const otherCount = all.length - rel.length;
  const st = stages(flame, boss);
  const dist = new Map<number, number>();
  for (const [n, pn] of lineCounts(boss)) {
    const totalCombos = choose(all.length, n);
    for (let k = 0; k <= Math.min(n, rel.length); k++) {
      const ways = choose(otherCount, n - k);
      if (!ways) continue;
      const w = (pn * ways) / totalCombos;
      for (const picked of combos(rel, k)) {
        const go = (i: number, sum: number, q: number) => {
          if (i === picked.length) return void dist.set(sum, (dist.get(sum) ?? 0) + w * q);
          for (const [s, ps] of st) go(i + 1, sum + score(picked[i], s), q * ps);
        };
        go(0, 0, 1);
      }
    }
  }
  return dist;
}

/** 점수 분포에서 "q 이상 확률" 표 — [점수, 그 점수 이상 나올 확률] 높은 점수부터 */
export function tail(dist: Map<number, number>): [number, number][] {
  const out: [number, number][] = [];
  let acc = 0;
  for (const [s, p] of [...dist].sort((x, y) => y[0] - x[0])) {
    acc += p;
    out.push([s, acc]);
  }
  return out;
}

function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

export interface Weights {
  main: Stat;
  sub: Stat;
  mainW: number;
  subW: number;
  attW: number;
  allW: number;
  hpW: number;
}

/** 방어구·장신구 점수 (주스탯 N급) — 줄 하나의 점수 */
export function lineScore(id: OptionId, stage: number, level: number, w: Weights, magic: boolean): number {
  const v = optionValue(id, level, stage);
  if (id === w.main) return v * w.mainW;
  if (id === w.sub) return v * w.subW;
  if (id.includes("+")) {
    const [a, b] = id.split("+");
    return (a === w.main || b === w.main ? v * w.mainW : 0) + (a === w.sub || b === w.sub ? v * w.subW : 0);
  }
  if (id === (magic ? "matt" : "att")) return v * w.attW;
  if (id === "all") return v * w.allW;
  if (id === "HP") return v * w.hpW;
  return 0;
}
