// 많이 찾는 큐브 목표 — 줄 수로 세는 목표(크뎀 2줄, 유효 3줄 등)를 레전드리 확률표로 미리 계산
// 유효 줄: 공 = 공격력 %(마력 % 도 같은 확률), 보 = 보스 몬스터 데미지, 방 = 몬스터 방어율 무시, 크뎀 = 크리티컬 데미지, 주 = STR %·올스탯 %(다른 주스탯도 같은 확률),
// 쿨감 = 스킬 재사용 대기시간 -N초 (초를 더함), 드롭 = 아이템 드롭률, 메소 = 메소 획득량
import { num } from "@/lib/format";
import { type Pot, rateWhere, type Table } from "@/lib/maple/cube";

type Cat = "공" | "보" | "방" | "크뎀" | "주" | "드롭" | "메소" | "";

function cat(t: string): Cat {
  if (/^공격력 \+\d+%$/.test(t)) return "공";
  if (t.startsWith("보스 몬스터 데미지")) return "보";
  if (t.startsWith("몬스터 방어율 무시")) return "방";
  if (t.startsWith("크리티컬 데미지")) return "크뎀";
  if (/^(STR|올스탯) \+\d+%$/.test(t)) return "주";
  if (t.startsWith("아이템 드롭률")) return "드롭";
  if (t.startsWith("메소 획득량")) return "메소";
  return "";
}

const n = (texts: string[], ...cs: Cat[]) => texts.filter((t) => cs.includes(cat(t))).length;
const coolSum = (texts: string[]) => texts.reduce((s, t) => s + (t.startsWith("스킬 재사용 대기시간") ? Number(t.match(/\d+/)![0]) : 0), 0);
const attSum = (texts: string[]) => texts.reduce((s, t) => s + (cat(t) === "공" ? Number(t.match(/\d+/)![0]) : 0), 0);

/** 레전드리 주스탯 % 한 줄 값 — L 은 레전드리 줄(200제 12·250제 13), U 는 한 등급 아래 "이탈" 줄(9·10). 올스탯은 각각 3 낮음 */
/** 횟수 "1,234번" — 표·결과 칸 같이 씀 */
export const count = (n: number) => `${num(Math.round(n))}번`;

export interface Tier {
  L: number;
  U: number;
}

interface CubePreset {
  name: string;
  desc: string | ((tier: Tier) => string);
  ok: (texts: string[], tier: Tier) => boolean;
}

const STATS = ["STR", "DEX", "INT", "LUK"];
/** 주스탯 하나의 % 합계 — 그 스탯 % + 올스탯 % */
const statSum = (texts: string[], stat: string) =>
  texts.reduce((sum, t) => {
    const m = t.match(/^(STR|DEX|INT|LUK|올스탯) \+(\d+)%$/);
    return m && (m[1] === stat || m[1] === "올스탯") ? sum + Number(m[2]) : sum;
  }, 0);
/** 네 주스탯 중 가장 높은 합계 — 장신구는 모든 직업이 껴서 어느 스탯이든 유효 */
const anyStatSum = (texts: string[]) => Math.max(...STATS.map((s) => statSum(texts, s)));

// 주스탯 줄 목표 — 합계로 셈(올스탯 포함). 2·3번째 줄은 보통 한 등급 아래 값(U)이고, 레전드리 값(L)으로 올라오면 "이탈":
// 2줄 L+U · 3줄 L+2U · 3줄(이탈) 2L+U · 3줄(올이탈) 3L (2026-11-08 사용자 — 방어구는 한 스탯, 장신구는 아무 스탯도 · 11-09 3줄·올이탈이 뒤바뀐 것 고침)
const statLines = (sum: (t: string[]) => number, label: string): CubePreset[] => [
  { name: `${label}2줄`, desc: ({ L, U }) => `합계 ${L + U}% 이상 (${L}+${U})`, ok: (t, { L, U }) => sum(t) >= L + U },
  { name: `${label}3줄`, desc: ({ L, U }) => `합계 ${L + 2 * U}% 이상 (${L}+${U}+${U})`, ok: (t, { L, U }) => sum(t) >= L + 2 * U },
  { name: `${label}3줄 (이탈)`, desc: ({ L, U }) => `합계 ${2 * L + U}% 이상 (${L}+${L}+${U})`, ok: (t, { L, U }) => sum(t) >= 2 * L + U },
  { name: `${label}3줄 (올이탈)`, desc: ({ L }) => `합계 ${3 * L}% 이상 (${L}+${L}+${L})`, ok: (t, { L }) => sum(t) >= 3 * L },
];
const oneStat = statLines((t) => statSum(t, "STR"), "");

interface PresetGroup {
  id: string;
  name: string;
  pot: Pot;
  /** PARTS 번호 (1부터) */
  part: number;
  /** 부위마다 확률이 다르면 고를 부위 (첫 번째가 기본) */
  parts?: { name: string; part: number }[];
  /** 표 위 기준 문구 */
  basis: string;
  presets: CubePreset[];
}

// 무기·보조무기 윗잠: 공·보·방이 유효
const weapon: CubePreset[] = [
  { name: "유효 3줄", desc: "세 줄 모두 공·보·방", ok: (t) => n(t, "공", "보", "방") === 3 },
  { name: "유효 3줄 (방무 제외)", desc: "세 줄 모두 공·보", ok: (t) => n(t, "공", "보") === 3 },
  { name: "3줄 (2·3번째 중 1줄 이탈)", desc: "첫 줄은 유효, 2·3번째 줄 중 하나는 이탈해도 됨", ok: (t) => ["공", "보", "방"].includes(cat(t[0])) && n(t.slice(1), "공", "보", "방") >= 1 },
  { name: "유효 2줄 (아무 줄 하나 이탈)", desc: "세 줄 중 두 줄 이상 공·보·방", ok: (t) => n(t, "공", "보", "방") >= 2 },
  { name: "공 3줄", desc: "공·공·공", ok: (t) => n(t, "공") === 3 },
  { name: "3줄 이탈", desc: "세 줄 모두 공·보·방이 아님", ok: (t) => n(t, "공", "보", "방") === 0 },
];

export const PRESET_GROUPS: PresetGroup[] = [
  {
    id: "glove", name: "장갑", pot: "black", part: 11, basis: "주스탯은 STR 기준(다른 주스탯도 같음)",
    presets: [
      { name: "크뎀 1줄", desc: "크뎀 한 줄 이상", ok: (t) => n(t, "크뎀") >= 1 },
      { name: "크뎀 1줄 + 주스탯 1줄", desc: "크뎀·주스탯%(올스탯% 포함) 각 한 줄 이상", ok: (t) => n(t, "크뎀") >= 1 && n(t, "주") >= 1 },
      { name: "크뎀 2줄", desc: "크뎀 두 줄 이상", ok: (t) => n(t, "크뎀") >= 2 },
      { name: "크뎀 2줄 + 주스탯 1줄", desc: "크뎀 두 줄 + 주스탯%", ok: (t) => n(t, "크뎀") === 2 && n(t, "주") === 1 },
      { name: "크뎀 3줄", desc: "세 줄 모두 크뎀", ok: (t) => n(t, "크뎀") === 3 },
    ],
  },
  {
    id: "hat", name: "모자", pot: "black", part: 6, basis: "주스탯은 STR 기준(다른 주스탯도 같음)",
    presets: [
      { name: "쿨감 2초", desc: "쿨타임 감소 합계 2초 이상", ok: (t) => coolSum(t) >= 2 },
      { name: "쿨감 2초 + 주스탯 1줄", desc: "쿨감 2초 이상 + 주스탯%(올스탯% 포함)", ok: (t) => coolSum(t) >= 2 && n(t, "주") >= 1 },
      { name: "쿨감 3초", desc: "쿨타임 감소 합계 3초 이상", ok: (t) => coolSum(t) >= 3 },
      { name: "쿨감 4초", desc: "쿨타임 감소 합계 4초 이상", ok: (t) => coolSum(t) >= 4 },
      { name: "쿨감 4초 + 주스탯 1줄", desc: "쿨감 4초(2초 두 줄) + 주스탯%", ok: (t) => coolSum(t) >= 4 && n(t, "주") >= 1 },
      { name: "쿨감 6초", desc: "세 줄 모두 -2초", ok: (t) => coolSum(t) >= 6 },
      { name: "주스탯 3줄", desc: "세 줄 모두 주스탯%(올스탯% 포함)", ok: (t) => n(t, "주") === 3 },
    ],
  },
  {
    id: "accessory", name: "장신구", pot: "black", part: 18, basis: "반지 기준(얼굴·눈·귀고리·펜던트도 같음) · 주스탯은 STR, 아무 스탯은 넷 중 하나",
    presets: [
      ...oneStat,
      ...statLines(anyStatSum, "아무 스탯 "),
      { name: "드롭 1줄", desc: "아이템 드롭률 한 줄 이상", ok: (t) => n(t, "드롭") >= 1 },
      { name: "드롭 2줄", desc: "아이템 드롭률 두 줄 이상", ok: (t) => n(t, "드롭") >= 2 },
      { name: "메소 1줄", desc: "메소 획득량 한 줄 이상", ok: (t) => n(t, "메소") >= 1 },
      { name: "메소 2줄", desc: "메소 획득량 두 줄 이상", ok: (t) => n(t, "메소") >= 2 },
      { name: "드롭 1줄 + 메소 1줄", desc: "드롭·메소 각 한 줄 이상", ok: (t) => n(t, "드롭") >= 1 && n(t, "메소") >= 1 },
      { name: "드롭 1줄 + 주스탯 1줄", desc: "드롭 + 주스탯%(올스탯% 포함)", ok: (t) => n(t, "드롭") >= 1 && n(t, "주") >= 1 },
      { name: "드롭 1줄 + 주스탯 2줄", desc: "드롭 + 주스탯% 두 줄", ok: (t) => n(t, "드롭") >= 1 && n(t, "주") >= 2 },
    ],
  },
  {
    id: "armor", name: "방어구", pot: "black", part: 7, basis: "주스탯 하나만 유효 — STR 기준(다른 주스탯도 같음), 올스탯 포함",
    parts: [
      { name: "상의", part: 7 },
      { name: "모자", part: 6 },
      { name: "하의", part: 9 },
      { name: "신발", part: 10 },
      { name: "망토·어깨·벨트", part: 12 },
    ],
    presets: oneStat,
  },
  { id: "weapon", name: "무기", pot: "black", part: 1, basis: "공 = 공격력 %(마력 % 도 같음)", presets: weapon },
  { id: "secondary", name: "보조무기", pot: "black", part: 3, basis: "공 = 공격력 %(마력 % 도 같음)", presets: weapon },
  // 엠블렘 윗잠엔 보공이 없어 공·방이 유효 — "방무 제외"는 공 3줄과 같아 뺌
  { id: "emblem", name: "엠블렘", pot: "black", part: 2, basis: "공 = 공격력 %(마력 % 도 같음)", presets: weapon.filter((p) => !p.name.includes("방무 제외")) },
  {
    id: "addiWeapon", name: "에디셔널 무기", pot: "addi", part: 1, basis: "공 = 공격력 %(마력 % 도 같음)",
    presets: [
      { name: "공 21% 이상", desc: "공 % 합계 21 이상 (12+9)", ok: (t) => attSum(t) >= 21 },
      { name: "공 30% 이상", desc: "공 % 합계 30 이상 (12+9+9)", ok: (t) => attSum(t) >= 30 },
      { name: "공·보·방", desc: "공·보·방 한 줄씩", ok: (t) => n(t, "공") === 1 && n(t, "보") === 1 && n(t, "방") === 1 },
      { name: "공·보·보", desc: "공 한 줄 + 보 두 줄", ok: (t) => n(t, "공") === 1 && n(t, "보") === 2 },
      { name: "공·공·보", desc: "공 두 줄 + 보 한 줄", ok: (t) => n(t, "공") === 2 && n(t, "보") === 1 },
      { name: "공·공·공", desc: "세 줄 모두 공", ok: (t) => n(t, "공") === 3 },
    ],
  },
];

/** 확률표에서 주스탯 줄 값 — 첫 줄의 STR % 가 레전드리(L), 둘째 줄의 그보다 낮은 STR % 가 이탈(U) */
export function tierOf(table: Table): Tier {
  const strs = (line: [string, number][]) => line.flatMap(([t]) => (/^STR \+\d+%$/.test(t) ? [Number(t.match(/\d+/)![0])] : []));
  const L = Math.max(0, ...strs(table[0]));
  const U = Math.max(0, ...strs(table[1]).filter((v) => v < L));
  return { L, U };
}

export const presetDesc = (p: CubePreset, tier: Tier) => (typeof p.desc === "string" ? p.desc : p.desc(tier));

/** 그 묶음의 목표마다 1회 확률 */
export const presetRates = (group: PresetGroup, table: Table): number[] => {
  const tier = tierOf(table);
  return group.presets.map((p) => rateWhere(table, (t) => p.ok(t, tier), null));
};
