export interface Result { price: number; fee: number; profit: number; margin: number; markup: number }

/** 이익 = 판매가 − 원가 − 기타 비용 − 판매가 × 수수료율. margin 은 판매가 대비, markup 은 원가 대비 % */
export function fromPrice(price: number, cost: number, extra: number, feeRate: number): Result {
  const fee = (price * feeRate) / 100;
  const profit = price - cost - extra - fee;
  return { price, fee, profit, margin: price ? (profit / price) * 100 : 0, markup: cost + extra ? (profit / (cost + extra)) * 100 : 0 };
}

/** 판매가 = (원가 + 기타 비용) ÷ (1 − 수수료율 − 목표 마진율) — 100원 단위로 올림 */
export function fromTarget(target: number, cost: number, extra: number, feeRate: number): Result | null {
  const rest = 1 - feeRate / 100 - target / 100;
  if (rest <= 0) return null;
  return fromPrice(Math.ceil((cost + extra) / rest / 100) * 100, cost, extra, feeRate);
}
