import { DAY } from "@/lib/maple/day";
import { mapleAsset } from "@/lib/maple/icon";

// 출처: 나무위키 "아케인심볼"·"어센틱심볼" 성장표·획득 수량 (2026-10-10 확인, 23주년 지급량 2배·1.5배 반영 후)
// 메소는 표의 레벨별 "필요 메소"를 만 메소 단위로 옮김 — 지역 합계가 원문 누적 메소와 같음 (아케인 6개 합 16억 2256만, 어센틱 8개 합 약 721억)
// 필요 성장치는 원문 공식과 표가 같음: 아케인 n²+11, 어센틱 9n²+20n (n = 현재 레벨)

export type SymbolKind = "arcane" | "authentic";

interface SymbolRegion {
  name: string; // API 심볼 이름의 " : " 뒤 (예: "아케인심볼 : 소멸의 여로")
  kind: SymbolKind;
  grand?: boolean; // 그랜드 어센틱 — 주스탯 대신 경험치·메소·드롭
  daily: number; // 일일 퀘스트 1회 개수
  weekly: number; // 주간 컨텐츠 1회 개수 (없으면 0)
  weeklyName?: string;
  /** 레벨 n → n+1 메소 (만 단위), 길이 = 최대 레벨 - 1 */
  meso: number[];
}

/** 지역 그림 — 게임 자료 심볼 아이템 번호(public/maple/symbol/{번호}.webp, 사용자 10-31 "심볼 이미지로 이쁘게") */
const ICON: Record<string, number> = {
  "소멸의 여로": 1712001, "츄츄 아일랜드": 1712002, 레헬른: 1712003, 아르카나: 1712004, 모라스: 1712005, 에스페라: 1712006,
  세르니움: 1713000, 아르크스: 1713001, 오디움: 1713002, 도원경: 1713003, 아르테리아: 1713004, 카르시온: 1713005, 탈라하트: 1714000, 기어드락: 1714001,
};

export const symbolIcon = (name: string) => mapleAsset(`/maple/symbol/${ICON[name]}.webp`);

export const MAX_LEVEL: Record<SymbolKind, number> = { arcane: 20, authentic: 11 };

const A = (name: string, weeklyName: string, meso: number[]): SymbolRegion => ({ name, kind: "arcane", daily: 40, weekly: 240, weeklyName, meso });
const T = (name: string, daily: number, meso: number[], grand = false): SymbolRegion => ({ name, kind: "authentic", grand, daily, weekly: 0, meso });

export const REGIONS: SymbolRegion[] = [
  A("소멸의 여로", "에르다 스펙트럼", [67, 86, 116, 158, 214, 282, 365, 462, 572, 699, 840, 998, 1171, 1361, 1569, 1794, 2037, 2298, 2577]),
  A("츄츄 아일랜드", "배고픈 무토", [84, 107, 144, 196, 264, 348, 449, 567, 701, 854, 1025, 1215, 1423, 1651, 1899, 2167, 2457, 2767, 3098]),
  A("레헬른", "미드나잇 체이서", [101, 128, 172, 233, 315, 414, 533, 672, 830, 1010, 1210, 1432, 1675, 1941, 2230, 2541, 2877, 3236, 3619]),
  A("아르카나", "스피릿 세이비어", [118, 149, 200, 271, 365, 480, 617, 777, 959, 1165, 1395, 1649, 1927, 2230, 2560, 2915, 3297, 3705, 4139]),
  A("모라스", "엔하임 디펜스", [135, 170, 228, 309, 415, 546, 701, 882, 1087, 1320, 1579, 1866, 2179, 2520, 2891, 3289, 3717, 4174, 4660]),
  A("에스페라", "프로텍트 에스페라", [151, 191, 256, 347, 466, 611, 785, 987, 1216, 1476, 1764, 2083, 2431, 2810, 3221, 3663, 4137, 4643, 5181]),
  T("세르니움", 30, [3650, 9120, 16070, 24190, 33150, 42620, 52290, 61820, 70900, 79200]),
  T("아르크스", 15, [4170, 10480, 18610, 28220, 39000, 50610, 62740, 75070, 87260, 99000]),
  T("오디움", 15, [4690, 11850, 21150, 32250, 44850, 58600, 73200, 88320, 103620, 118800]),
  T("도원경", 15, [5220, 13220, 23680, 36280, 50700, 66600, 83660, 101560, 119980, 138600]),
  T("아르테리아", 15, [5740, 14590, 26220, 40320, 56550, 74590, 94120, 114810, 136350, 158400]),
  T("카르시온", 15, [6260, 15960, 28760, 44350, 62400, 82580, 104580, 128060, 152710, 178200]),
  T("탈라하트", 15, [11360, 29330, 53580, 83770, 119600, 160720, 206830, 257600, 312690, 371800], true),
  T("기어드락", 15, [13970, 36170, 66270, 103930, 148850, 200680, 259120, 323840, 394500, 470800], true),
];

/** 레벨 n 에서 다음 레벨까지 필요한 성장치 */
export const needOf = (kind: SymbolKind, n: number) => (kind === "arcane" ? n * n + 11 : 9 * n * n + 20 * n);

/** 레벨 n 의 포스 (아케인 10(n+2), 어센틱 10n) */
export const forceOf = (kind: SymbolKind, n: number) => (n <= 0 ? 0 : kind === "arcane" ? 10 * (n + 2) : 10 * n);

/** 레벨 n 의 주스탯 (일반 직업 — 제논·데몬어벤져는 다름). 그랜드 어센틱은 0 */
export const statOf = (r: SymbolRegion, n: number) => (n <= 0 || r.grand ? 0 : r.kind === "arcane" ? 100 * (n + 2) : 100 * (2 * n + 3));

interface Plan {
  symbols: number; // 목표까지 더 모을 심볼 수
  meso: number; // 메소 (원 단위)
}

/** 지금 레벨·성장치 → 목표 레벨까지 남은 심볼 수와 강화 메소 */
export function planOf(r: SymbolRegion, level: number, growth: number, target: number): Plan {
  let symbols = -growth;
  let meso = 0;
  for (let n = level; n < target; n++) {
    symbols += needOf(r.kind, n);
    meso += r.meso[n - 1] * 10_000;
  }
  return { symbols: Math.max(0, symbols), meso };
}

/** 탈세 — 모아 둔 성장치로 지금 바로 올릴 수 있는데 안 올린 레벨과 그 강화 메소, 한 레벨씩(steps — n → n+1 메소) */
export function overdueOf(r: SymbolRegion, level: number, growth: number) {
  let meso = 0;
  const steps: { from: number; meso: number }[] = [];
  for (let n = level; n > 0 && n < MAX_LEVEL[r.kind] && growth >= needOf(r.kind, n); n++) {
    growth -= needOf(r.kind, n);
    meso += r.meso[n - 1] * 10_000;
    steps.push({ from: n, meso: r.meso[n - 1] * 10_000 });
  }
  return { levels: steps.length, meso, steps };
}

/**
 * 남은 심볼을 모으는 날 수 — 오늘(today, UTC 자정 날짜값)부터 하루씩 일일 퀘스트, 목요일마다 주간 컨텐츠를 더함
 * doneToday: 오늘 일일 퀘스트를 이미 함 · weeklyDone: 이번 주 주간 컨텐츠를 이미 함 · bonus: 일일 퀘스트 1회 추가 심볼(이벤트 스킬). 끝나는 날짜(일일 퀘스트를 한 날) 반환, 0 개면 today
 */
export function finishDate(r: SymbolRegion, symbols: number, today: number, opts: { weekly: boolean; doneToday: boolean; weeklyDone: boolean; bonus: number }) {
  if (symbols <= 0) return today;
  let have = 0;
  for (let d = 0; d < 3650; d++) {
    const day = today + d * DAY;
    if (d > 0 || !opts.doneToday) have += r.daily + opts.bonus;
    const thursday = new Date(day).getUTCDay() === 4;
    if (opts.weekly && r.weekly && ((d === 0 && !opts.weeklyDone) || (d > 0 && thursday))) have += r.weekly;
    if (have >= symbols) return day;
  }
  return null;
}
