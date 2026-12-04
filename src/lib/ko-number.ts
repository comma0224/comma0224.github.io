// 큰 수를 한국어 단위(만·억·조·경)로 — 세 단계
//   요약 shortKo '1.24억' — 좁은 칸(큰 단위 하나 + 소수 둘째 자리까지)
//   보통 formatKo '1억 2400만' — 계산 결과·표(큰 단위 두 개까지, 아래는 버림)
//   전체 fullKo '1억 2395만 4523' — 정확한 값(모든 단위)
// 음수는 긴 빼기 '−'
import { num } from "./format";

const compact = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 2 });

/** 요약 — 123.12억 · 1.24억 · 2610만 · 950 */
export const shortKo = (n: number) => `${n < 0 ? "−" : ""}${compact.format(Math.abs(n))}`;

const UNITS: [number, string][] = [[1e16, "경"], [1e12, "조"], [1e8, "억"], [1e4, "만"]];

function parts(n: number, limit: number) {
  const v = Math.round(Math.abs(n));
  const sign = n < 0 && v ? "−" : "";
  if (v < 1e4) return `${sign}${num(v)}`;
  const out: string[] = [];
  let rest = v;
  for (const [size, name] of UNITS) {
    if (rest >= size) {
      out.push(`${num(Math.floor(rest / size))}${name}`);
      rest %= size;
      if (out.length === limit) break;
    } else if (out.length && limit === 2) break;
  }
  if (limit > 2 && rest) out.push(String(rest));
  return sign + out.join(" ");
}

/** 보통 — '1조 4658억'(단위 두 개까지) */
export const formatKo = (n: number) => parts(n, 2);
/** 전체 — '1억 2395만 4523' */
export const fullKo = (n: number) => parts(n, 99);
/** 금액 '1,234,567원' — 반올림 */
export const won = (n: number) => `${num(Math.round(n))}원`;
