import { monthlyIncomeTax } from "./withholding";

// 연봉 실수령액 — 매달 떼는 4대보험(근로자 몫)·소득세(간이세액표)·지방소득세. 연말정산 결과와는 다를 수 있다
// 2026년 요율 (2026-10 확인): 국민연금 4.75%(전체 9.5%, 기준소득월액 41만~659만 — 2026-07 부터), 건강보험 3.595%(전체 7.19%),
// 장기요양 = 건강보험료 × 13.14%, 고용보험 0.9%. 보험료는 10원 미만 버림(고용보험은 원 미만), 지방소득세 = 소득세 × 10%
const RATES = {
  pension: 0.0475,
  pensionMin: 410_000,
  pensionMax: 6_590_000,
  health: 0.03595,
  care: 0.1314,
  employment: 0.009,
} as const;

export interface SalaryInput {
  annual: number; // 연봉(원)
  severanceIncluded: boolean; // 퇴직금 포함 연봉 → 13 으로 나눔
  nonTaxable: number; // 월 비과세(식대 등)
  family: number; // 공제대상가족(본인 포함)
  children: number; // 그중 8~20세 자녀
  withholdingRate: 0.8 | 1 | 1.2; // 원천징수 비율
}

export interface SalaryResult {
  monthly: number; // 월급(세전)
  taxable: number; // 과세 대상 월급
  pension: number;
  health: number;
  care: number;
  employment: number;
  incomeTax: number;
  localTax: number;
  deduction: number;
  net: number; // 월 실수령
}

const floor10 = (n: number) => Math.floor(n / 10) * 10;

export function calcSalary(i: SalaryInput): SalaryResult {
  const monthly = Math.floor(i.annual / (i.severanceIncluded ? 13 : 12));
  const taxable = Math.max(0, monthly - i.nonTaxable);
  // 국민연금 기준소득월액은 천원 미만 버림 + 상·하한
  const base = Math.min(RATES.pensionMax, Math.max(RATES.pensionMin, Math.floor(taxable / 1000) * 1000));
  const pension = taxable > 0 ? floor10(base * RATES.pension) : 0;
  const health = floor10(taxable * RATES.health);
  const care = floor10(health * RATES.care);
  const employment = Math.floor(taxable * RATES.employment);
  const incomeTax = floor10(monthlyIncomeTax(taxable, i.family, i.children) * i.withholdingRate);
  const localTax = floor10(incomeTax * 0.1);
  const deduction = pension + health + care + employment + incomeTax + localTax;
  return { monthly, taxable, pension, health, care, employment, incomeTax, localTax, deduction, net: monthly - deduction };
}
