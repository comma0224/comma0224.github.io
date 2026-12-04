export type Cycle = "month" | "year";
export interface Year { year: number; principal: number; balance: number }

/** 납입은 매달 초. 월복리는 매달 이자를 붙이고, 연복리는 한 해 동안 단리로 쌓았다가 연말에 합친다 */
export function simulate(initial: number, monthly: number, rate: number, years: number, cycle: Cycle): Year[] {
  const rows: Year[] = [];
  let balance = initial;
  let principal = initial;
  for (let y = 1; y <= years; y++) {
    let pending = 0;
    for (let m = 0; m < 12; m++) {
      balance += monthly;
      principal += monthly;
      if (cycle === "month") balance *= 1 + rate / 12;
      else pending += balance * (rate / 12);
    }
    balance += pending;
    rows.push({ year: y, principal, balance });
  }
  return rows;
}
