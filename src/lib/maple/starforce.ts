// 스타포스 확률·비용 — 나무위키 "메이플스토리/스타포스 강화"(2026-10 확인). 메이플 플랜 강화 운이 씀 — 패치마다 여기만 고친다
// 시기: A 2025-03-20 개편 전 · B 개편 뒤(30성 확장) · C 2026-03-19 스타캐치 폐지 뒤(성공 ×1.05 가 기본, 파괴는 실패 몫 비율 그대로)

type StarEra = "A" | "B" | "C";
export const starEra = (date: string): StarEra => (date < "2025-03-20" ? "A" : date < "2026-03-19" ? "B" : "C");

/** 스타캐치 없는 성공 확률 (%) — 현재 성(0~) → 다음 성 */
const SUCCESS_RAW: Record<"A" | "B", number[]> = {
  A: [95, 90, 85, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 30, 30, 30, 30, 30, 30, 30, 3, 2, 1],
  B: [95, 90, 85, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 30, 30, 15, 15, 15, 30, 15, 15, 10, 10, 10, 7, 5, 3, 1],
};
/** 스타캐치 없는 파괴 확률 (%) — 15성부터 */
const DESTROY_RAW: Record<"A" | "B", Record<number, number>> = {
  A: { 15: 2.1, 16: 2.1, 17: 2.1, 18: 2.8, 19: 2.8, 20: 7, 21: 7, 22: 19.4, 23: 29.4, 24: 39.6 },
  B: { 15: 2.1, 16: 2.1, 17: 6.8, 18: 6.8, 19: 8.5, 20: 10.5, 21: 12.75, 22: 17, 23: 18, 24: 18, 25: 18, 26: 18.6, 27: 19, 28: 19.4, 29: 19.8 },
};

/** 그 시기 최대 성(이 성부터는 강화 없음) */
export const starLimit = (era: StarEra) => SUCCESS_RAW[era === "A" ? "A" : "B"].length;

/** 성공·파괴 확률 (0~1) — 이벤트·할인 전. 스타캐치(starCatch)면 성공 ×1.05·파괴는 실패 몫 비율 그대로, C 시기는 늘 스타캐치 */
export function starChance(star: number, era: StarEra, starCatch = false): { success: number; destroy: number } {
  const k = era === "A" ? "A" : "B";
  const p = (SUCCESS_RAW[k][star] ?? 0) / 100;
  const q = (DESTROY_RAW[k][star] ?? 0) / 100;
  if (era !== "C" && !starCatch) return { success: p, destroy: q };
  const p2 = Math.min(1, p * 1.05);
  return { success: p2, destroy: p < 1 ? (q * (1 - p2)) / (1 - p) : 0 };
}

/** 비용 식의 나눗수 — 0~9성은 (S+1)¹ / 36, 10성부터 (S+1)^2.7 / 나눗수. A 시기는 15성부터 모두 200 */
const DIVISOR: Record<number, number> = { 10: 571, 11: 314, 12: 214, 13: 157, 14: 107, 15: 200, 16: 200, 17: 150, 18: 70, 19: 45, 20: 200, 21: 125 };

/** 할인 전 1회 강화 비용(메소) — 십의 자리에서 반올림 */
export function starCost(level: number, star: number, era: StarEra = "C"): number {
  const l3 = level ** 3;
  const divisor = star < 15 || era !== "A" ? (DIVISOR[star] ?? 200) : 200;
  const raw = star < 10 ? 1000 + (l3 * (star + 1)) / 36 : 1000 + (l3 * (star + 1) ** 2.7) / divisor;
  return Math.round(raw / 100) * 100;
}
