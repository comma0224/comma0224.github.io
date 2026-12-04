export type Product = "installment" | "deposit";
export type Interest = "simple" | "compound";

/** m 개월째까지 넣은 원금과 붙은 이자(세전). r 은 월 이율 */
export function at(product: Product, interest: Interest, amount: number, r: number, m: number) {
  if (product === "deposit") return { principal: amount, interest: interest === "simple" ? amount * r * m : amount * ((1 + r) ** m - 1) };
  // 적금: k번째 달에 넣은 돈은 (m − k + 1)개월 이자를 받는다
  const earned = interest === "simple" ? amount * r * ((m * (m + 1)) / 2) : r === 0 ? 0 : amount * (((1 + r) * ((1 + r) ** m - 1)) / r - m);
  return { principal: amount * m, interest: earned };
}
