// 안전한 난수(crypto) — 뽑기·비밀번호처럼 공정해야 하는 곳

/** 0 ~ n-1 균등 — 나머지 연산 치우침을 없애려고 넘치는 값은 다시 뽑는다 */
export function randomIndex(n: number) {
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

/** Fisher–Yates 섞기(새 배열) */
export function shuffle<T>(list: readonly T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
