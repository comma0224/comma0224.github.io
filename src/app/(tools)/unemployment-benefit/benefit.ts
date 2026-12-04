// 구직급여(실업급여) — 고용보험법 제45·46·50조. 2026-01-01 이후 이직자 기준
// 갱신: 하한액은 매년 최저임금(1월), 상한액은 고시 변경 때. 2026 상한 68,100원 · 하한 66,048원(최저임금 10,320원 × 80% × 8시간)

export const MIN_WAGE = 10_320;
export const DAILY_MAX = 68_100;
const DAILY_MIN_RATE = 0.8;
const BENEFIT_RATE = 0.6;

// 소정급여일수 — [가입기간 구간][50세 미만, 50세 이상·장애인]
export const PERIODS = ["1년 미만", "1년 ~ 3년 미만", "3년 ~ 5년 미만", "5년 ~ 10년 미만", "10년 이상"];
const DAYS: [number, number][] = [
  [120, 120],
  [150, 180],
  [180, 210],
  [210, 240],
  [240, 270],
];

interface BenefitInput {
  wage3m: number; // 퇴사 전 3개월 세전 임금 합계
  days3m: number; // 그 3개월의 날수
  hours: number; // 하루 소정근로시간
  period: number; // PERIODS 순번
  senior: boolean; // 50세 이상 또는 장애인
}

export function calculateBenefit({ wage3m, days3m, hours, period, senior }: BenefitInput) {
  const averageWage = days3m > 0 ? wage3m / days3m : 0; // 1일 평균임금
  const min = Math.floor(MIN_WAGE * DAILY_MIN_RATE * Math.min(8, Math.max(1, hours))); // 하한은 소정근로시간에 비례 (8시간 기준)
  const raw = Math.floor(averageWage * BENEFIT_RATE);
  const daily = Math.min(DAILY_MAX, Math.max(min, raw));
  const days = DAYS[period][senior ? 1 : 0];
  return { averageWage, raw, min, daily, days, total: daily * days, month: daily * 28, capped: raw > DAILY_MAX ? "max" : raw < min ? "min" : null };
}
