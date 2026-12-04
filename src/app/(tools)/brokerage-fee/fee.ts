export type Deal = "sale" | "jeonse" | "monthly";

const MAN = 10_000;
const EOK = 100_000_000;
// 주택 중개보수 상한(2021-10-19 시행) — [이 금액 미만, 상한요율 %, 한도액]
const SALE_RATES: [number, number, number?][] = [[5_000 * MAN, 0.6, 250_000], [2 * EOK, 0.5, 800_000], [9 * EOK, 0.4], [12 * EOK, 0.5], [15 * EOK, 0.6], [Infinity, 0.7]];
const RENT_RATES: [number, number, number?][] = [[5_000 * MAN, 0.5, 200_000], [1 * EOK, 0.4, 300_000], [6 * EOK, 0.3], [12 * EOK, 0.4], [15 * EOK, 0.5], [Infinity, 0.6]];

/** 월세 거래금액 = 보증금 + 월세 × 100, 그 값이 5천만 원 미만이면 × 70 */
export function dealAmount(deal: Deal, price: number, rent: number) {
  if (deal !== "monthly") return price;
  const amount = price + rent * 100;
  return amount < 5_000 * MAN ? price + rent * 70 : amount;
}

export function fee(deal: Deal, amount: number) {
  const [, rate, limit] = (deal === "sale" ? SALE_RATES : RENT_RATES).find(([under]) => amount < under)!;
  const raw = Math.floor((amount * rate) / 100);
  return { rate, limit, fee: limit === undefined ? raw : Math.min(raw, limit) };
}
