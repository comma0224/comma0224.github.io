// 잠재능력 재설정 기대값 — 옵션 확률표는 넥슨 확률형 아이템 안내(잠재능력 재설정/블랙·프라임 큐브, 에디셔널) 확률 검색 결과를
// 2026-10-12 받아 public/maple/cube/{black|addi}-{등급}.json 에 둠 ({부위}-{레벨 구간}: [첫·두·세 번째 줄 [옵션, %]])
// 실버 큐브(최고 유니크)·브론즈 에디셔널 큐브(최고 에픽)는 같은 안내의 "장인의 큐브/실버 큐브"·"수상한 에디셔널 큐브/브론즈 에디셔널 큐브" 표 —
// 2026-11-08 받아 silver-{1~3}·bronze-{1~2}.json (메멘토·카르마 이름이 붙어도 같은 표, 등급 상승 천장 없음)
// 등급 상승 확률·천장: 같은 안내 페이지. 메소 재설정 비용: 나무위키 "큐브 삭제 및 잠재능력 재설정 메소화/타임라인"(에디셔널 레어·에픽은 이후 50% 조정)

import { mapleAsset } from "./icon";

export type Pot = "black" | "addi";
export type Grade = 1 | 2 | 3 | 4; // 레어 · 에픽 · 유니크 · 레전드리
export const GRADE_NAMES: Record<Grade, string> = { 1: "레어", 2: "에픽", 3: "유니크", 4: "레전드리" };
export const POT_NAMES: Record<Pot, string> = { black: "잠재능력", addi: "에디셔널 잠재능력" };

/** 낮은 등급 큐브 — 잠재는 실버(유니크까지), 에디셔널은 브론즈(에픽까지). 옵션 확률표 파일이 따로 있음 */
export const LOW_CUBE: Record<Pot, { file: string; name: string; maxGrade: Grade }> = {
  black: { file: "silver", name: "실버 큐브", maxGrade: 3 },
  addi: { file: "bronze", name: "브론즈 에디셔널 큐브", maxGrade: 2 },
};

export const PARTS = [
  "무기", "엠블렘", "보조무기(포스실드·소울링 제외)", "포스실드·소울링", "방패", "모자", "상의", "한벌옷", "하의", "신발",
  "장갑", "망토", "벨트", "어깨장식", "얼굴장식", "눈장식", "귀고리", "반지", "펜던트", "기계심장",
];

/** 장비 레벨 → 확률표 구간 (80~119 · 120~200 · 201~) */
export function levelKey(level: number) {
  if (level < 120) return "100";
  if (level <= 200) return "120";
  return "201";
}

/** 등급 상승 — 수단별 [레어→에픽, 에픽→유니크, 유니크→레전드리] 확률과 천장 (최고 등급이 낮으면 줄이 짧음, 천장 없으면 Infinity) */
interface Method {
  id: string;
  name: string;
  pot: Pot;
  up: number[];
  ceiling: number[];
  /** 메소 재설정이면 true (비용표 사용), 아니면 큐브 가격 입력 */
  meso: boolean;
  /** 소비 큐브(실버·브론즈) — 가격 칸이 따로, 1회마다 감정 비용 */
  low?: boolean;
}

export const METHODS: Method[] = [
  { id: "reset", name: "잠재능력 재설정 (메소)", pot: "black", up: [0.15, 0.035, 0.014], ceiling: [10, 42, 107], meso: true },
  { id: "black", name: "블랙 큐브", pot: "black", up: [0.15, 0.035, 0.014], ceiling: [10, 42, 107], meso: false },
  { id: "silver", name: "실버 큐브", pot: "black", up: [0.047619, 0.011858], ceiling: [Infinity, Infinity], meso: false, low: true },
  { id: "addiReset", name: "에디셔널 잠재능력 재설정 (메소)", pot: "addi", up: [0.02381, 0.009804, 0.007], ceiling: [62, 152, 214], meso: true },
  { id: "addiCube", name: "에디셔널·화이트 에디셔널 큐브", pot: "addi", up: [0.047619, 0.019608, 0.007], ceiling: [31, 76, 214], meso: false },
  { id: "bronze", name: "브론즈 에디셔널 큐브", pot: "addi", up: [0.004], ceiling: [Infinity], meso: false, low: true },
];

/** 메소 재설정 1회 비용 [레어, 에픽, 유니크, 레전드리] — 장비 레벨 1~159 · 160~199 · 200~249 · 250~ */
const RESET_COST: Record<Pot, number[][]> = {
  black: [
    [4_000_000, 16_000_000, 34_000_000, 40_000_000],
    [4_250_000, 17_000_000, 36_125_000, 42_500_000],
    [4_500_000, 18_000_000, 38_250_000, 45_000_000],
    [5_000_000, 20_000_000, 42_500_000, 50_000_000],
  ],
  addi: [
    [9_750_000, 27_300_000, 66_300_000, 78_000_000],
    [10_375_000, 29_050_000, 70_550_000, 83_000_000],
    [11_000_000, 30_800_000, 74_800_000, 88_000_000],
    [12_250_000, 34_300_000, 83_300_000, 98_000_000],
  ],
};

export function resetCost(pot: Pot, level: number, grade: Grade) {
  const band = level < 160 ? 0 : level < 200 ? 1 : level < 250 ? 2 : 3;
  return RESET_COST[pot][band][grade - 1];
}

/**
 * 감정 비용 — 소비 큐브(실버·브론즈 에디셔널)를 쓰면 1회마다 메소로 감정. 블랙·에디셔널(캐시 큐브)·메소 재설정은 없음.
 * 장비 레벨 L: ~30 무료 · 31~70 0.5L² · 71~120 2.5L² · 121~ 20L² (나무위키 "잠재능력" 2026-11-08 — 120제 36,000 은 커뮤니티 글로 교차 확인).
 * 통찰력(성향)으로 120 이하 무료, 감정 돋보기(130~200제, 큐브를 쓰면 자동 소모)가 있으면 무료
 */
export function identifyCost(level: number) {
  if (level <= 30) return 0;
  if (level <= 70) return 0.5 * level ** 2;
  if (level <= 120) return 2.5 * level ** 2;
  return 20 * level ** 2;
}
/** 감정을 무료로 할 수단이 있는 레벨 — 120 이하 통찰력, 130~200 감정 돋보기 */
export const identifyFreeable = (level: number) => (level > 30 && level <= 120) || (level >= 130 && level <= 200);

/** 천장 있는 기하분포 — 평균 시도 수 */
export const ceilingMean = (p: number, n: number) => (1 - (1 - p) ** n) / p;
/** 천장 있는 기하분포 — q 확률로 끝나는 시도 수 */
export const ceilingAt = (p: number, n: number, q: number) => Math.min(n, Math.ceil(Math.log(1 - q) / Math.log(1 - p)));

/** 옵션 문장 → 합칠 열쇠·수치 ("STR +12%" → STR%, 12) — 숫자로 끝나지 않는 옵션은 문장 그대로 1개 */
export function parseOption(text: string): { key: string; value: number } {
  const m = text.match(/^(.*?)\s*([+-])\s*(\d+)(%|초)?$/);
  if (!m) return { key: text, value: 1 };
  return { key: `${m[1]}${m[4] ?? ""}`, value: Number(m[3]) };
}

export type Table = [string, number][][];

/** 고를 수 있는 목표 열쇠 — 표에 나오는 열쇠 + 주스탯%(올스탯% 포함) */
export function goalKeys(table: Table) {
  const keys = new Set<string>();
  for (const line of table) for (const [t] of line) keys.add(parseOption(t).key);
  const out = [...keys];
  if (keys.has("올스탯%")) for (const s of ["STR", "DEX", "INT", "LUK"]) if (keys.has(`${s}%`)) out.unshift(`${s}%+올스탯%`);
  return out;
}

/** 열쇠 하나가 이 옵션에서 얼마나 오르는지 */
function gain(key: string, option: { key: string; value: number }) {
  if (key.endsWith("+올스탯%")) {
    const stat = key.slice(0, -"+올스탯%".length);
    return option.key === stat || option.key === "올스탯%" ? option.value : 0;
  }
  return option.key === key ? option.value : 0;
}

export interface Goal {
  key: string;
  min: number;
}

// 한 장비에 정해진 수만 나오는 옵션 — 앞 줄에 나오면 뒷줄 후보에서 빼고 남은 확률(표기확률 / (100% - 뺀 옵션 확률 합))로 다시 나눔
// 출처: 넥슨 확률 안내 블랙·에디셔널 큐브 페이지 아래 "대상 장비에 따른 옵션"(웹 아카이브 2026-07-15·07-28 사본, 2026-10-22 확인) —
// 제한은 "쓸만한 스킬 계열·피격 후 무적시간 증가 최대 1개", "피격 시 데미지 % 무시·일정 시간 무적 최대 2개" 둘뿐(보공·방무 제한 없음).
// 같은 페이지의 "기존과 완전히 같은 결과면 다시 재설정" 규칙은 계산에 넣지 않음(영향이 아주 작음)
export const ONE = (t: string) => t.includes("쓸만한") || t.includes("피격 후 무적시간");
export const TWO = (t: string) => /피격 시 .*(무시|무적)/.test(t);

/**
 * 한 번 재설정해서 목표 세트 중 하나라도 모두 채울 확률.
 * fixed: 프라임 큐브의 고정 첫 줄 (그 줄은 돌리지 않음)
 */
export function successRate(table: Table, sets: Goal[][], fixed: string | null): number {
  const valid = sets.filter((s) => s.length > 0);
  if (!valid.length) return 0;
  return rateWhere(table, (texts) => {
    const picked = texts.map(parseOption);
    return valid.some((set) => set.every((g) => picked.reduce((sum, o) => sum + gain(g.key, o), 0) >= g.min));
  }, fixed);
}

/** 한 번 재설정해서 세 줄(줄 순서대로 옵션 문장)이 ok 를 만족할 확률 */
export function rateWhere(table: Table, ok: (texts: string[]) => boolean, fixed: string | null): number {
  const parsed = table.map((line) => line.map(([t, p]) => ({ t, p: p / 100 })));
  let total = 0;
  const walk = (line: number, picked: { t: string }[], p: number) => {
    if (line === 3) {
      if (ok(picked.map((x) => x.t))) total += p;
      return;
    }
    if (line === 0 && fixed !== null) return walk(1, [{ t: fixed }], p);
    // 앞 줄에 나온 제한 옵션 때문에 빠지는 후보
    const ones = picked.some((x) => ONE(x.t));
    const twos = picked.filter((x) => TWO(x.t)).length >= 2;
    const cands = parsed[line].filter((c) => !(ones && ONE(c.t)) && !(twos && TWO(c.t)));
    const sum = cands.reduce((s, c) => s + c.p, 0);
    for (const c of cands) walk(line + 1, [...picked, c], (p * c.p) / sum);
  };
  walk(0, [], 1);
  return total;
}

/** 확률 p 로 q 만큼 끝내는 시도 수 */
export function triesAt(p: number, q: number) {
  if (p >= 1) return 1;
  return Math.ceil(Math.log(1 - q) / Math.log(1 - p));
}

// 옵션 확률표 파일 받기 — 큐브 계산기·프리셋 표·투자 추천·강화 운이 같이 쓴다. 한 번 받은 파일은 다시 받지 않고, 실패하면 다음에 다시 받는다
const tableCache = new Map<string, Promise<unknown>>();
export function loadCubeTable<T>(file: string): Promise<T> {
  let p = tableCache.get(file);
  if (!p) {
    p = fetch(mapleAsset(`/maple/cube/${file}.json`)).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
    p.catch(() => tableCache.delete(file));
    tableCache.set(file, p);
  }
  return p as Promise<T>;
}
