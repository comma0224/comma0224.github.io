/**
 * 가우스 소거 — a 는 [계수…, 상수] 줄. 해가 없으면(특이 행렬) Infinity 로 채운다
 * 강화 기대값(어빌리티·주문서·스타포스)의 상태별 연립방정식에 쓴다
 */
export function solve(a: number[][]) {
  const n = a.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const d = a[col][col];
    if (!d) return a.map(() => Infinity);
    for (let r = 0; r < n; r++) {
      if (r === col || !a[r][col]) continue;
      const f = a[r][col] / d;
      for (let k = col; k <= n; k++) a[r][k] -= f * a[col][k];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}
