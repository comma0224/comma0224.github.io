const MAX = 1e12; // 나눗셈으로 소인수분해할 수 있는 크기(√ = 100만 번)

export function readNumbers(text: string): { numbers: number[]; error?: string } {
  const numbers: number[] = [];
  for (const p of text.split(/[\s,;]+/).filter(Boolean)) {
    const n = Number(p);
    if (!Number.isInteger(n) || n < 1) return { numbers: [], error: `1 이상의 정수가 아니에요.. (${p})` };
    if (n > MAX) return { numbers: [], error: "1조보다 큰 수는 못 해요.." };
    numbers.push(n);
  }
  return { numbers };
}

/** 소인수분해 — [소수, 지수][] */
export function factorize(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const power = (e: number) => (e === 1 ? "" : [...String(e)].map((d) => SUP[Number(d)]).join(""));
export const factorText = (f: [number, number][]) => (f.length ? f.map(([p, e]) => `${p}${power(e)}`).join(" × ") : "1");

export function divisors(f: [number, number][]) {
  let list = [1];
  for (const [p, e] of f) {
    const next: number[] = [];
    for (const d of list) for (let i = 0, x = d; i <= e; i++, x *= p) next.push(x);
    list = next;
  }
  return list.sort((a, b) => a - b);
}

const gcd2 = (a: bigint, b: bigint): bigint => (b ? gcd2(b, a % b) : a);

/** 최소공배수는 수가 많으면 2^53 을 넘어 bigint 로 */
export function gcdLcm(numbers: number[]) {
  let gcd = 0n;
  let lcm = 1n;
  for (const n of numbers) {
    const b = BigInt(n);
    gcd = gcd2(b, gcd);
    lcm = (lcm / gcd2(lcm, b)) * b;
  }
  return { gcd, lcm };
}
