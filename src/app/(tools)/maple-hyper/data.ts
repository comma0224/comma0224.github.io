// 출처: 나무위키 "스탯(메이플스토리)" 5. 하이퍼 스탯 — 레벨업당 획득량·포인트 요구량·스탯 목록 (2026-10-10 확인)
// 검증: 227레벨 608·275레벨 1266·300레벨 1698 포인트(원문 각주), NEXON API 291레벨 1536 포인트와 같음

/** 하이퍼 스탯 레벨 n 을 올리는 데 드는 포인트 (n = 1~15) */
export const COST = [1, 2, 4, 8, 10, 15, 20, 25, 30, 35, 50, 65, 80, 95, 110];

/** 0 → n 레벨까지 누적 포인트 */
export const costTo = (n: number) => COST.slice(0, n).reduce((a, b) => a + b, 0);

/** 캐릭터 레벨로 받은 전체 포인트 — 140레벨 3포인트, 10레벨 구간마다 1씩 늘고 290~300 은 18 */
export function pointsAt(level: number) {
  let sum = 0;
  for (let l = 140; l <= Math.min(level, 300); l++) sum += Math.min(18, 3 + Math.floor((l - 140) / 10));
  return sum;
}

interface HyperStat {
  type: string; // NEXON API stat_type
  label: string;
  max: number;
  unit: string;
  /** 레벨당 증가량 — [n 레벨까지, 값] 구간 (뒤 구간은 그 레벨을 넘은 뒤 값) */
  steps: [number, number][];
}

const S = (type: string, per: number, unit = "%", label = type): HyperStat => ({ type, label, max: 15, unit, steps: [[15, per]] });

export const STATS: HyperStat[] = [
  S("STR", 30, ""),
  S("DEX", 30, ""),
  S("INT", 30, ""),
  S("LUK", 30, ""),
  S("HP", 2, "%", "최대 HP"),
  S("MP", 2, "%", "최대 MP"),
  { type: "DF/TF", label: "DF/TF (데몬 슬레이어·제로)", max: 10, unit: "", steps: [[10, 10]] },
  { type: "크리티컬 확률", label: "크리티컬 확률", max: 15, unit: "%", steps: [[5, 1], [15, 2]] },
  S("크리티컬 데미지", 1),
  S("방어율 무시", 3),
  S("데미지", 3),
  { type: "보스 몬스터 공격 시 데미지 증가", label: "보스 몬스터 데미지", max: 15, unit: "%", steps: [[5, 3], [15, 4]] },
  { type: "일반 몬스터 공격 시 데미지 증가", label: "일반 몬스터 데미지", max: 15, unit: "%", steps: [[5, 3], [15, 4]] },
  { type: "상태 이상 내성", label: "상태 이상 내성", max: 15, unit: "", steps: [[5, 1], [15, 2]] },
  S("공격력/마력", 3, ""),
  { type: "획득 경험치", label: "획득 경험치", max: 15, unit: "%", steps: [[10, 0.5], [15, 1]] },
  { type: "아케인포스", label: "아케인포스", max: 15, unit: "", steps: [[10, 5], [15, 10]] },
];

/** 레벨 n 의 효과 합 */
export function effectOf(stat: HyperStat, n: number) {
  let sum = 0;
  let from = 0;
  for (const [to, per] of stat.steps) {
    sum += Math.max(0, Math.min(n, to) - from) * per;
    from = to;
  }
  return sum;
}
