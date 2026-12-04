// 많이 쓰는 어빌리티 조합 — 인벤 "전직업 어빌 정리본"(2026-09, 레레레 기준 직업별 조합)에 나온 조합
// 이름 첫 글자가 첫 줄. 레유유 = 첫 줄 레전드리 + 2·3번째 줄 유니크 이상(일반 재설정), 레레레 = 세 줄 모두 레전드리(고급 재설정) — 수치는 그 등급 아무 수치
import { type Grade, type Method, OPTION_BY_ID, thresholds } from "./ability";
import { type Stages, stagePlans, type Target } from "./plan";

export type ComboGrade = "luu" | "lll";
export const COMBO_GRADE_NAMES: Record<ComboGrade, string> = { luu: "레유유", lll: "레레레" };

export interface Combo {
  name: string;
  /** 첫 줄 옵션이 맨 앞 */
  options: string[];
  /** 같은 확률로 바꿔 넣어도 되는 옵션 안내 */
  note?: string;
}

export const COMBOS: Combo[] = [
  { name: "패보상", options: ["passive", "boss", "abnormal"] },
  { name: "패보재", options: ["passive", "boss", "cooldown"] },
  { name: "패보크", options: ["passive", "boss", "crit"] },
  { name: "재보상", options: ["cooldown", "boss", "abnormal"] },
  { name: "재보피", options: ["cooldown", "boss", "hpRate"], note: "피 = 최대 HP %(데몬어벤져)" },
  { name: "보재상", options: ["boss", "cooldown", "abnormal"] },
  { name: "보상공", options: ["boss", "abnormal", "att"], note: "공 대신 마력이어도 같은 값" },
];

/** 그 등급의 가장 낮은 수치 (그 등급이 없으면 레전드리) */
function gradeMin(id: string, g: Grade) {
  const o = OPTION_BY_ID.get(id)!;
  const grade = o.values[g] ? g : 2;
  return { option: o, min: thresholds(o).find((t) => t.grade === grade)!.value };
}

export function comboTargets(c: Combo, grade: ComboGrade): Target[] {
  return c.options.map((id, i) => gradeMin(id, grade === "lll" || i === 0 ? 2 : 1));
}

/** 레유유는 일반 재설정, 레레레는 고급 재설정 */
export const comboMethod = (grade: ComboGrade): Method => (grade === "lll" ? "advanced" : "normal");

/** 명성치 기준 (반값은 화면에서 ½) */
export function comboStages(grade: ComboGrade): Stages[] {
  return COMBOS.map((c) => stagePlans({ method: comboMethod(grade), targets: comboTargets(c, grade), fameRate: 1, medal: null, abyss: null }));
}
