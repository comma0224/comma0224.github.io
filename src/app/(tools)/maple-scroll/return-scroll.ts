// 놀긍 리턴작 — 리턴 스크롤을 쓰고 놀라운 긍정의 혼돈 주문서를 발라, 목표가 아니면 되돌리기를 반복
// 리턴 스크롤: 실패해도 업그레이드 횟수가 줄지 않고, 성공해도 결과를 보고 되돌릴 수 있다 → 횟수(1작)마다 독립인 반복 시도
// 출처: 넥슨 확률 안내 "놀라운 긍정의 혼돈 주문서"(옵션마다 따로), 나무위키 "메이플스토리/주문서 강화"(리턴 4억·펫장비 5억, 놀긍 60% 50만·100% 3억 — 2026-10 확인)

/** 놀긍 결과 — 지금 장비에 있는 옵션마다 따로 (+5 는 없다) */
export const CHAOS_GAIN: [number, number][] = [[0, 0.183827], [1, 0.330081], [2, 0.238669], [3, 0.138661], [4, 0.049438], [6, 0.059324]];

/** 한 옵션이 at 이상 오를 확률 */
export function atLeast(at: number) {
  return CHAOS_GAIN.filter(([v]) => v >= at).reduce((s, [, p]) => s + p, 0);
}

export interface ReturnInput {
  scrollRate: 0.6 | 1; // 놀긍 60%·100%
  scrollPrice: number; // 놀긍 1장 메소
  returnPrice: number; // 리턴 스크롤 1장 메소
  attack: number; // 목표 공/마 이상 (1~6)
  stat: number; // 목표 주스탯 이상 (0 = 안 봄)
  count: number; // 리턴작 할 횟수(작)
}

interface ReturnResult {
  chance: number; // 한 번 시도에 목표가 나올 확률
  attempts: number; // 1작 평균 시도 수
  perSlot: number; // 1작 평균 메소
  total: number; // count 작 평균 메소
  median: number; // count 작 중앙값 메소
  unlucky: number; // count 작 상위 90% (10% 는 이보다 더 든다)
}

/** 시도 수 분포 — count 작을 채우는 데 든 시도 수(음이항)의 분위수 */
function attemptsQuantile(count: number, q: number, at: number) {
  // k = 실패 수, pmf(k) = C(k+n-1, k) q^n (1-q)^k — 로그로 차례로
  let logP = count * Math.log(q);
  let cdf = 0;
  for (let k = 0; k < 50_000_000; k++) {
    if (k > 0) logP += Math.log((k + count - 1) / k) + Math.log(1 - q);
    cdf += Math.exp(logP);
    if (cdf >= at) return count + k;
  }
  return Infinity;
}

export function solveReturn(i: ReturnInput): ReturnResult | null {
  const chance = i.scrollRate * atLeast(i.attack) * (i.stat > 0 ? atLeast(i.stat) : 1);
  if (!(chance > 0) || i.count < 1) return null;
  const tryCost = i.scrollPrice + i.returnPrice;
  const attempts = 1 / chance;
  return {
    chance,
    attempts,
    perSlot: tryCost * attempts,
    total: tryCost * attempts * i.count,
    median: tryCost * attemptsQuantile(i.count, chance, 0.5),
    unlucky: tryCost * attemptsQuantile(i.count, chance, 0.9),
  };
}
