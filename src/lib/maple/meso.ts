// 필드 메소 획득 제한 — 나무위키 "메이플스토리/재화"(2026-10-31 조회): 하루 상한(메소 획득량 증가·레벨 차이 감소 전 기본 메소만 셈) ·
// 몬스터 기본 메소 = 몬스터 레벨 × 6~9배(평균 7.5배)
import { KILLS_PER_MOB, type HuntMap } from "./monsters";

/** 캐릭터 레벨의 하루 필드 메소 상한 — 1~99 2,000만 · 100~199 4,000만 · 200~259 8,000만 + 200을 넘는 5레벨마다 500만 · 260~ 1억 5,000만 + 260을 넘는 5레벨마다 1,000만 */
export function dailyMesoCap(level: number) {
  if (level < 100) return 2e7;
  if (level < 200) return 4e7;
  if (level < 260) return 8e7 + Math.floor((level - 200) / 5) * 5e6;
  return 1.5e8 + Math.floor((Math.min(level, 300) - 260) / 5) * 1e7;
}

/** 몬스터 1마리 평균 기본 메소 — 레벨 × 7.5 */
const mobMeso = (mobLevel: number) => mobLevel * 7.5;

/** 그 사냥터에서 하루 메소 상한까지 걸리는 시간 — 상한 ÷ (시간당 처치 수 × 평균 기본 메소) */
export function hoursToMesoCap(level: number, map: HuntMap) {
  const perHour = map.mobs * KILLS_PER_MOB * mobMeso((map.lo + map.hi) / 2);
  return perHour > 0 ? dailyMesoCap(level) / perHour : 0;
}
