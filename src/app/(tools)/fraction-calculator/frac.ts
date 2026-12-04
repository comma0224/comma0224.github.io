// 분수 — 분모는 늘 양수, 기약분수로 둔다(bigint 라 큰 분모도 정확)

export interface Frac { n: bigint; d: bigint }
export type Op = "+" | "-" | "×" | "÷";

const abs = (x: bigint) => (x < 0n ? -x : x);
function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

function frac(n: bigint, d: bigint): Frac {
  if (d === 0n) throw new Error("0 으로 나눌 수 없어요..");
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}

const neg = (f: Frac, minus: unknown) => (minus ? { n: -f.n, d: f.d } : f);

/** '3/4' · '-1 2/3'(대분수) · '0.75' · '5' */
export function parseFrac(text: string): Frac | null {
  const t = text.trim().replace(/−/g, "-");
  let m = /^(-)?(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) return neg(frac(BigInt(m[2]) * BigInt(m[4]) + BigInt(m[3]), BigInt(m[4])), m[1]);
  m = /^(-?\d+)\s*\/\s*(-?\d+)$/.exec(t);
  if (m) return frac(BigInt(m[1]), BigInt(m[2]));
  m = /^(-)?(\d*)\.?(\d*)$/.exec(t);
  if (m && (m[2] || m[3])) return neg(frac(BigInt((m[2] || "0") + m[3]), 10n ** BigInt(m[3].length)), m[1]);
  return null;
}

export function calc(a: Frac, b: Frac, op: Op): Frac {
  if (op === "+") return frac(a.n * b.d + b.n * a.d, a.d * b.d);
  if (op === "-") return frac(a.n * b.d - b.n * a.d, a.d * b.d);
  if (op === "×") return frac(a.n * b.n, a.d * b.d);
  return frac(a.n * b.d, a.d * b.n);
}

export const show = (f: Frac) => (f.d === 1n ? String(f.n) : `${f.n}/${f.d}`);

export function mixed(f: Frac) {
  const whole = abs(f.n) / f.d;
  const rest = abs(f.n) % f.d;
  if (!whole || !rest) return null;
  return `${f.n < 0n ? "-" : ""}${whole} ${rest}/${f.d}`;
}

/** 소수 — 순환하면 반복 부분을 괄호로(1/3 → 0.(3)), 너무 길면 줄인다 */
export function decimal(f: Frac, limit = 40) {
  const sign = f.n < 0n ? "-" : "";
  const n = abs(f.n);
  let r = n % f.d;
  if (!r) return sign + String(n / f.d);
  const digits: string[] = [];
  const seen = new Map<bigint, number>();
  while (r && !seen.has(r) && digits.length < limit) {
    seen.set(r, digits.length);
    r *= 10n;
    digits.push(String(r / f.d));
    r %= f.d;
  }
  const head = `${sign}${n / f.d}.`;
  if (!r) return head + digits.join("");
  const at = seen.get(r);
  if (at === undefined) return `${head}${digits.join("")}…`;
  return `${head}${digits.slice(0, at).join("")}(${digits.slice(at).join("")})`;
}
