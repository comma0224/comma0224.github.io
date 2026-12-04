// 주택용 전기요금 — 한전 전기공급약관 주택용(2023-05-16 요금, 2026-10 기준 주택용 동결), 기후환경요금 9원·연료비조정 +5원(2026 4분기 — 한전 2026-09-21 발표 동결 확인)
// 갱신: 한전 요금 조정·분기별 연료비조정단가 발표 때 (기후환경·연료비조정은 화면에서 바꿀 수 있게 둠)

export type Voltage = "low" | "high";

interface Tariff {
  base: [number, number, number]; // 기본요금(원/호) — 마지막 단계 하나만
  rate: [number, number, number]; // 전력량요금(원/kWh) — 구간마다
  superUser: number; // 1,000kWh 초과(하계·동계)
}

export const TARIFFS: Record<Voltage, Tariff> = {
  low: { base: [910, 1600, 7300], rate: [120.0, 214.6, 307.3], superUser: 736.2 },
  high: { base: [730, 1260, 6060], rate: [105.0, 174.0, 242.3], superUser: 601.3 },
};

// 누진 구간 상한(kWh) — 하계(7·8월)는 넓음
export const STEPS = { normal: [200, 400], summer: [300, 450] };
const SUPER_USER_KWH = 1000;
export const FUND_RATE = 0.027; // 전력산업기반기금 (2025-07~)

export interface BillInput {
  kwh: number;
  voltage: Voltage;
  season: "normal" | "summer" | "winter"; // winter = 12·1·2월 (슈퍼유저 적용 계절)
  climate: number; // 기후환경요금 원/kWh
  fuel: number; // 연료비조정요금 원/kWh
}

const floor10 = (n: number) => Math.floor(n / 10) * 10;

export function calculateBill({ kwh, voltage, season, climate, fuel }: BillInput) {
  const t = TARIFFS[voltage];
  const [s1, s2] = season === "summer" ? STEPS.summer : STEPS.normal;
  const step = kwh <= s1 ? 0 : kwh <= s2 ? 1 : 2;
  const base = t.base[step];
  let energy = Math.min(kwh, s1) * t.rate[0] + Math.max(0, Math.min(kwh, s2) - s1) * t.rate[1];
  const superUser = season !== "normal" && kwh > SUPER_USER_KWH;
  if (superUser) energy += (SUPER_USER_KWH - s2) * t.rate[2] + (kwh - SUPER_USER_KWH) * t.superUser;
  else energy += Math.max(0, kwh - s2) * t.rate[2];
  energy = Math.floor(energy);
  const climateFee = Math.floor(kwh * climate);
  const fuelFee = Math.trunc(kwh * fuel); // 음수(할인)도 원 미만은 버림
  // 전기요금계는 원 단위 그대로(각 항목을 원 미만 절사한 합) — 10원 미만 절사는 기반기금·청구 합계만.
  // 출처: 한전 전기요금계산기 "청구금액 계산 순서"(home.kepco.co.kr/kepco/front/html/CY/J/A/CYJAPP002.html, 2026-10-22 확인)
  //   기본요금·사용량요금 원 미만 절사 → 전기요금계 = 합 → 부가세 원 미만 4사5입 → 기반기금 10원 미만 절사 → 청구 합계 10원 미만 절사
  const subtotal = base + energy + climateFee + fuelFee; // 전기요금계
  const vat = Math.round(subtotal * 0.1);
  const fund = floor10(subtotal * FUND_RATE);
  const total = floor10(subtotal + vat + fund);
  return { step: step + 1, superUser, base, energy, climateFee, fuelFee, subtotal, vat, fund, total };
}
