// 대출 상환 계산 — 월 단위, 이자는 회차마다 원 단위로 반올림, 마지막 회차에서 잔액을 맞춤

export type Method = "annuity" | "equal-principal" | "bullet";

export interface Row {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export function schedule(amount: number, yearRate: number, months: number, method: Method): Row[] {
  const r = yearRate / 100 / 12;
  const rows: Row[] = [];
  let balance = amount;
  // 원리금균등 월 상환액 (이자 0% 면 원금만 나눔)
  const annuity = r === 0 ? amount / months : (amount * r * (1 + r) ** months) / ((1 + r) ** months - 1);
  for (let month = 1; month <= months; month++) {
    const interest = Math.round(balance * r);
    let principal =
      method === "annuity" ? Math.round(annuity) - interest
      : method === "equal-principal" ? Math.round(amount / months)
      : 0;
    if (month === months) principal = balance;
    principal = Math.min(principal, balance);
    balance -= principal;
    rows.push({ month, payment: principal + interest, principal, interest, balance });
  }
  return rows;
}

export const totalInterest = (rows: Row[]) => rows.reduce((s, r) => s + r.interest, 0);
