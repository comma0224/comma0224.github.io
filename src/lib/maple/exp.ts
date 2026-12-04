// 경험치 계산 — 레벨·% ↔ 경험치, 경험치 더하기, 성장의 비약·교환권(메이플 서치 레벨업 계산·메이플 플랜)
import { advCouponExp, couponExp, MAX_LEVEL, needOf } from "./exp-table";

export interface LevelState {
  level: number;
  /** 이번 레벨에서 쌓인 경험치 */
  exp: number;
}

/** 레벨·% → 상태(% 는 0~99.999) */
export const fromPercent = (level: number, percent: number): LevelState => ({ level, exp: Math.floor((needOf(level) * percent) / 100) });

export const percentOf = (s: LevelState) => (s.level >= MAX_LEVEL ? 100 : (s.exp / needOf(s.level)) * 100);

/** a 레벨 0% → b 레벨 0% 까지 필요한 경험치 */
export function expBetween(a: number, b: number) {
  let sum = 0;
  for (let l = a; l < b; l++) sum += needOf(l);
  return sum;
}

/** 지금 상태에서 목표 레벨 0% 까지 남은 경험치 */
export const remainingTo = (s: LevelState, target: number) => Math.max(0, expBetween(s.level, target) - s.exp);

/** 경험치를 더해 레벨업(300 에서 멈춤) */
export function addExp(s: LevelState, gain: number): LevelState {
  let { level, exp } = s;
  exp += gain;
  while (level < MAX_LEVEL && exp >= needOf(level)) {
    exp -= needOf(level);
    level++;
  }
  return level >= MAX_LEVEL ? { level: MAX_LEVEL, exp: 0 } : { level, exp };
}

export const levelText = (s: LevelState) => (s.level >= MAX_LEVEL ? `Lv.${MAX_LEVEL}` : `Lv.${s.level} ${percentOf(s).toFixed(3)}%`);

// 성장의 비약: 범위 안이면 지금 레벨 필요 경험치만큼(1업), 범위 위면 범위 마지막 레벨의 필요 경험치(나무위키 표와 대조)
export interface ExpItem {
  id: string;
  name: string;
  /** 쓸 수 있는 가장 낮은 레벨 */
  min: number;
  /** 성장의 비약만 — 1업이 되는 가장 높은 레벨(그 위는 이 레벨의 필요 경험치만큼) */
  max?: number;
  gain: (level: number) => number;
}

const elixir = (id: string, name: string, min: number, max: number): ExpItem => ({ id, name, min, max, gain: (level) => needOf(Math.min(level, max)) });

export const EXP_ITEMS: ExpItem[] = [
  elixir("extreme", "익스트림 성장의 비약 (130~199)", 130, 199),
  elixir("e209", "성장의 비약 (200~209)", 200, 209),
  elixir("e219", "성장의 비약 (200~219)", 200, 219),
  elixir("e229", "성장의 비약 (200~229)", 200, 229),
  elixir("e239", "태풍 성장의 비약 (200~239)", 200, 239),
  elixir("e249", "성장의 비약 (200~249)", 200, 249),
  elixir("e259", "성장의 비약 (200~259)", 200, 259),
  elixir("true-extreme", "진 익스트림 성장의 비약 (200~259)", 200, 259),
  elixir("e269", "성장의 비약 (200~269)", 200, 269),
  elixir("e279", "성장의 비약 (200~279)", 200, 279),
  elixir("hyper", "하이퍼 성장의 비약 (260~284)", 260, 284),
  // 진 하이퍼: 에브리메이플 표(284 이하 1업, 285부터 284 필요 경험치) — 쓰기 시작하는 레벨은 확인 못 해 하이퍼와 같게
  elixir("true-hyper", "진 하이퍼 성장의 비약 (~284)", 260, 284),
  { id: "coupon", name: "EXP 교환권 (200~260)", min: 200, gain: (level) => couponExp(Math.min(level, 260)) },
  { id: "adv-coupon", name: "상급 EXP 교환권 (260~)", min: 260, gain: advCouponExp },
];

/** 아이템 n개를 차례로 씀(쓸 때 레벨 기준) */
export function applyItems(s: LevelState, item: ExpItem, count: number) {
  let state = s;
  let total = 0;
  for (let i = 0; i < count && state.level < MAX_LEVEL && state.level >= item.min; i++) {
    const gain = item.gain(state.level);
    if (!gain) break;
    total += gain;
    state = addExp(state, gain);
  }
  return { state, total };
}

/** 목표 레벨까지 아이템이 몇 개 드는지 — max 개로도 안 되면 null */
export function countToTarget(start: LevelState, item: ExpItem, target: number, max = 9999) {
  let state = start;
  for (let n = 0; n <= max; n++) {
    if (state.level >= target) return n;
    if (state.level < item.min) return null;
    const gain = item.gain(state.level);
    if (!gain) return null;
    state = addExp(state, gain);
  }
  return null;
}
