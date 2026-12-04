import { byIso, dec } from "@/lib/format";

// 환율 — 지금 환율: ExchangeRate-API 무료판(open.er-api.com, 하루 한 번 갱신, 출처 표시 필요)
//        지난 환율: Frankfurter(유럽중앙은행 기준, 30개 통화)

const LATEST_URL = "https://open.er-api.com/v6/latest/KRW";
const HISTORY_URL = "https://api.frankfurter.dev/v1";

// 자주 쓰는 통화 — 한국어 이름, 100단위로 보는 통화(엔·동 등)
export const CURRENCIES: { code: string; name: string; unit?: number }[] = [
  { code: "KRW", name: "대한민국 원" },
  { code: "USD", name: "미국 달러" },
  { code: "JPY", name: "일본 엔", unit: 100 },
  { code: "EUR", name: "유로" },
  { code: "CNY", name: "중국 위안" },
  { code: "GBP", name: "영국 파운드" },
  { code: "HKD", name: "홍콩 달러" },
  { code: "TWD", name: "대만 달러" },
  { code: "VND", name: "베트남 동", unit: 100 },
  { code: "THB", name: "태국 바트" },
  { code: "PHP", name: "필리핀 페소" },
  { code: "SGD", name: "싱가포르 달러" },
  { code: "MYR", name: "말레이시아 링깃" },
  { code: "IDR", name: "인도네시아 루피아", unit: 100 },
  { code: "AUD", name: "호주 달러" },
  { code: "NZD", name: "뉴질랜드 달러" },
  { code: "CAD", name: "캐나다 달러" },
  { code: "CHF", name: "스위스 프랑" },
  { code: "MNT", name: "몽골 투그릭" },
  { code: "INR", name: "인도 루피" },
  { code: "AED", name: "아랍에미리트 디르함" },
  { code: "TRY", name: "튀르키예 리라" },
  { code: "MXN", name: "멕시코 페소" },
  { code: "BRL", name: "브라질 헤알" },
  { code: "RUB", name: "러시아 루블" },
  { code: "KZT", name: "카자흐스탄 텡게" },
  { code: "SEK", name: "스웨덴 크로나" },
  { code: "NOK", name: "노르웨이 크로네" },
  { code: "DKK", name: "덴마크 크로네" },
  { code: "CZK", name: "체코 코루나" },
  { code: "PLN", name: "폴란드 즈워티" },
  { code: "HUF", name: "헝가리 포린트" },
  { code: "ZAR", name: "남아공 랜드" },
];

export const HISTORY_CODES = new Set("AUD BRL CAD CHF CNY CZK DKK EUR GBP HKD HUF IDR ILS INR ISK JPY KRW MXN MYR NOK NZD PHP PLN RON SEK SGD THB TRY USD ZAR".split(" "));

export interface Latest {
  updated: number; // ms
  rates: Record<string, number>; // 1원 = rates[code] 그 통화
}

export async function fetchLatest(): Promise<Latest> {
  const res = await fetch(LATEST_URL).catch(() => null);
  const data = res?.ok ? await res.json() : null;
  if (data?.result !== "success") throw new Error("환율을 받지 못했어요..");
  return { updated: data.time_last_update_unix * 1000, rates: data.rates };
}

// from 1 → to 의 날짜별 값 (최근 days 일)
export async function fetchHistory(from: string, to: string, days: number, today: Date) {
  const start = new Date(today.getTime() - days * 86_400_000).toISOString().slice(0, 10);
  const res = await fetch(`${HISTORY_URL}/${start}..?base=${from}&symbols=${to}`);
  if (!res.ok) throw new Error("history");
  const data = await res.json();
  return Object.entries(data.rates as Record<string, Record<string, number>>)
    .map(([date, r]) => ({ date, value: r[to] }))
    .sort((a, b) => byIso(a.date, b.date));
}

export const nameOf = (code: string) => CURRENCIES.find((c) => c.code === code)?.name ?? code;
export const unitOf = (code: string) => CURRENCIES.find((c) => c.code === code)?.unit ?? 1;

// 1 from = ? to
export const cross = (rates: Record<string, number>, from: string, to: string) => rates[to] / rates[from];

/** 큰 값은 소수 둘째, 1 아래는 여섯째 자리까지 */
export const formatMoney = (value: number) => dec(value, value >= 100 ? 2 : value >= 1 ? 4 : 6);
