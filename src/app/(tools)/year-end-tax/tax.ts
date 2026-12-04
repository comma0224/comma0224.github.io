// 연말정산 간이 계산 — 2026년 귀속(2027년 1월 정산) 근로소득 기준, 소득세법·조세특례제한법 (2026-10 확인)
// 넣은 항목만 계산한다: 인적공제(기본), 국민연금·건강·고용보험, 신용카드 등, 자녀·연금계좌·월세·의료비·보장성 보험료 세액공제, 표준세액공제
// (교육비·기부금은 넣지 않음)
// 갱신: 세율·근로소득공제·세액공제는 세법 개정 때, 카드 공제 한도는 조특법 개정 때 (2026: 자녀 1명당 기본한도 +50만(7천 초과 +25만))

export interface TaxInput {
  salary: number; // 총급여(비과세 제외)
  prepaid: number; // 기납부 소득세(원천징수 합계)
  dependents: number; // 기본공제 대상(본인 포함)
  children: number; // 자녀 수(카드 공제 한도용)
  children8: number; // 그중 8세 이상(자녀세액공제)
  pension: number; // 국민연금 본인 부담
  insurance: number; // 건강·장기요양·고용보험 본인 부담
  credit: number; // 신용카드 사용액
  debit: number; // 체크카드·현금영수증
  market: number; // 전통시장·대중교통
  retirement: number; // 연금저축·IRP 납입
  rent: number; // 월세 연간 지급액 (무주택 세대주)
  medicalSelf: number; // 의료비 — 본인·6세 이하·65세 이상·장애인 (한도 없음)
  medicalOther: number; // 의료비 — 그 밖 기본공제 대상 가족 (700만 한도)
  protection: number; // 보장성 보험료 (장애인전용 제외)
}

const BRACKETS: [number, number][] = [
  [14_000_000, 0.06],
  [50_000_000, 0.15],
  [88_000_000, 0.24],
  [150_000_000, 0.35],
  [300_000_000, 0.38],
  [500_000_000, 0.4],
  [1_000_000_000, 0.42],
  [Infinity, 0.45],
];

function incomeTax(base: number) {
  let tax = 0;
  let prev = 0;
  for (const [limit, rate] of BRACKETS) {
    if (base <= prev) break;
    tax += (Math.min(base, limit) - prev) * rate;
    prev = limit;
  }
  return Math.floor(tax);
}

// 근로소득공제 (한도 2,000만)
function earnedDeduction(s: number) {
  const d = s <= 5e6 ? s * 0.7 : s <= 15e6 ? 3.5e6 + (s - 5e6) * 0.4 : s <= 45e6 ? 7.5e6 + (s - 15e6) * 0.15 : s <= 1e8 ? 12e6 + (s - 45e6) * 0.05 : 14.75e6 + (s - 1e8) * 0.02;
  return Math.floor(Math.min(d, 20e6));
}

// 근로소득세액공제와 총급여별 한도
function earnedCredit(calculated: number, s: number) {
  const credit = calculated <= 1.3e6 ? calculated * 0.55 : 715_000 + (calculated - 1.3e6) * 0.3;
  const limit =
    s <= 33e6 ? 740_000 : s <= 70e6 ? Math.max(660_000, 740_000 - (s - 33e6) * 0.008) : s <= 120e6 ? Math.max(500_000, 660_000 - (s - 70e6) * 0.5) : Math.max(200_000, 500_000 - (s - 120e6) * 0.5);
  return Math.floor(Math.min(credit, limit));
}

// 신용카드 등 소득공제 — 총급여 25% 를 넘게 쓴 만큼, 신용카드부터 채움
function cardDeduction(i: TaxInput) {
  let threshold = i.salary * 0.25;
  const spend = (amount: number) => {
    const over = Math.max(0, amount - threshold);
    threshold = Math.max(0, threshold - amount);
    return over;
  };
  const credit = spend(i.credit) * 0.15;
  const debit = spend(i.debit) * 0.3;
  const market = spend(i.market) * 0.4;
  const total = credit + debit + market;
  const low = i.salary <= 70e6;
  const baseLimit = (low ? 3e6 : 2.5e6) + Math.min(i.children, 2) * (low ? 0.5e6 : 0.25e6);
  const extraLimit = low ? 3e6 : 2e6;
  const deduction = Math.min(total, baseLimit) + Math.min(Math.max(0, total - baseLimit), market, extraLimit);
  return Math.floor(deduction);
}

// 의료비 세액공제 15% (소득세법 제59조의4 ②, 시행령 제118조의5 — 국세청 "의료비·보험료 세액공제" 안내 2026-10-22 확인)
// 총급여 3% 를 넘게 쓴 만큼: 그 밖 가족 의료비에서 먼저 3% 를 빼고(700만 한도), 모자라면 남은 3% 를 본인 등 의료비에서 뺌(한도 없음)
// 미숙아 20%·난임 30%·산후조리원 한도는 나누지 않음(간이)
function medicalCredit(i: TaxInput) {
  const threshold = i.salary * 0.03;
  const other = Math.min(7e6, Math.max(0, i.medicalOther - threshold));
  const self = Math.max(0, i.medicalSelf - Math.max(0, threshold - i.medicalOther));
  return Math.floor((other + self) * 0.15);
}

// 보장성 보험료 세액공제 — 연 100만 원 한도 12% (소득세법 제59조의4 ①, 같은 안내)
const protectionCredit = (amount: number) => Math.floor(Math.min(amount, 1e6) * 0.12);

function childCredit(n: number) {
  if (n <= 0) return 0;
  if (n === 1) return 250_000;
  return 550_000 + (n - 2) * 400_000;
}

export function calculateYearEnd(i: TaxInput) {
  const earned = earnedDeduction(i.salary);
  const income = Math.max(0, i.salary - earned);
  const personal = i.dependents * 1_500_000;
  const card = cardDeduction(i);
  const retirementRate = i.salary <= 55e6 ? 0.15 : 0.12;
  const retirement = Math.floor(Math.min(i.retirement, 9e6) * retirementRate);
  const rentRate = i.salary <= 55e6 ? 0.17 : i.salary <= 80e6 ? 0.15 : 0;
  const rent = Math.floor(Math.min(i.rent, 10e6) * rentRate);
  const child = childCredit(i.children8);
  const medical = medicalCredit(i);
  const protection = protectionCredit(i.protection);

  // 특별공제(보험료 소득공제·의료비·보장성 보험료·월세)를 받는 쪽과 표준세액공제(13만)를 받는 쪽 중 세금이 적은 쪽
  const run = (standard: boolean) => {
    const base = Math.max(0, income - personal - i.pension - (standard ? 0 : i.insurance) - card);
    const calculated = incomeTax(base);
    const credits = earnedCredit(calculated, i.salary) + child + retirement + (standard ? 130_000 : rent + medical + protection);
    const decided = Math.max(0, calculated - credits);
    return { base, calculated, credits: Math.min(credits, calculated), decided, standard };
  };
  const special = run(false);
  const standard = run(true);
  const best = standard.decided < special.decided ? standard : special;
  const local = Math.floor((best.decided * 0.1) / 10) * 10;
  const refund = i.prepaid - best.decided; // + 면 돌려받음
  return { earned, income, personal, card, retirement, rent: best.standard ? 0 : rent, medical: best.standard ? 0 : medical, protection: best.standard ? 0 : protection, child, ...best, local, refund, localRefund: Math.floor(i.prepaid * 0.1) - local };
}
