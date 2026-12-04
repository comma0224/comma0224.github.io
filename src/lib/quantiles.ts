// 확률별 값(분위) — 메이플 강화 계산기(스타포스·주문서·어빌리티·큐브·추가옵션)이 확률(x)·비용(y) 그래프에 같이 씀

/** 표본 → 하위 0~100% 1% 간격 값(101개) */
export function quantiles(values: ArrayLike<number>): number[] {
  const sorted = Float64Array.from(values).sort();
  const n = sorted.length;
  return Array.from({ length: 101 }, (_, i) => sorted[Math.min(n - 1, Math.floor((i / 100) * n))]);
}

/** 확률 p 로 나올 때까지 반복(기하분포) — 하위 N% 안에 끝나는 횟수(101개, 100% 는 무한이라 99% 값으로) */
export function geometricQuantiles(p: number): number[] {
  const at = (q: number) => (p >= 1 ? 1 : Math.max(1, Math.ceil(Math.log(1 - q) / Math.log(1 - p))));
  return Array.from({ length: 101 }, (_, i) => at(Math.min(i, 99) / 100));
}

/** 같은 입력이면 같은 결과가 나오는 난수(mulberry32) — 렌더 중 시뮬레이션도 화면이 흔들리지 않게 */
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
