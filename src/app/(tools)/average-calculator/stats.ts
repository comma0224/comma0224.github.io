/** 띄어쓰기·쉼표·줄바꿈으로 나눈 숫자(천 단위 쉼표 '1,234' 는 줄·공백으로 나눌 때만 숫자로) */
export function readNumbers(text: string) {
  const byLine = /[\s;]/.test(text.trim());
  const parts = text.split(byLine ? /[\s;]+/ : /,/).map((s) => s.trim()).filter(Boolean);
  const numbers: number[] = [];
  const wrong: string[] = [];
  for (const p of parts) {
    const n = Number(byLine ? p.replace(/,/g, "") : p);
    if (Number.isFinite(n)) numbers.push(n);
    else wrong.push(p);
  }
  return { numbers, wrong };
}

export function stats(xs: number[]) {
  const n = xs.length;
  const sorted = [...xs].sort((a, b) => a - b);
  const sum = xs.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const sq = xs.reduce((a, x) => a + (x - mean) ** 2, 0);
  const counts = new Map<number, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const modes = top > 1 ? [...counts].filter(([, c]) => c === top).map(([x]) => x).sort((a, b) => a - b) : [];
  return { n, sum, mean, median, modes, min: sorted[0], max: sorted[n - 1], variance: sq / n, sd: Math.sqrt(sq / n), sampleSd: n > 1 ? Math.sqrt(sq / (n - 1)) : null };
}
