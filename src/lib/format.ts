// 화면에 숫자·날짜를 보여 주는 형식 — 모든 도구가 이것만 쓴다(toLocaleString·padStart·localeCompare 를 화면마다 적지 않게, 나중에 언어를 늘려도 여기 한 곳 — ESLint 가 본다).
// 시각은 서버가 UTC(…Z)로 주고, 여기서 보는 사람의 시간대로 바꿔 보여 준다. 목록·표의 '몇 분 전'은 components/time-ago

/** 두 자리로 — 7 → "07"(시각·날짜의 칸) */
// eslint-disable-next-line no-restricted-syntax -- 형식 도우미 자신
export const pad2 = (n: number) => String(n).padStart(2, "0");
const pad = pad2;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const NUM = new Intl.NumberFormat("ko-KR");
const TEXT = new Intl.Collator("ko", { numeric: true });

type When = Date | string | number;
const toDate = (d: When) => (d instanceof Date ? d : new Date(d));

/** 날짜·시각 글자(ISO — 2026-11-21, …T05:00:00Z) 순 정렬 — 글자 순서가 곧 시간 순서라 그대로 견준다. 이름은 byText */
export function byIso(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** 이름 순 정렬 — 가나다, 숫자는 값으로(파일 2 < 파일 10). list.sort(byText) · list.sort((a, b) => byText(a.name, b.name)) */
export function byText(a: string, b: string): number {
  return TEXT.compare(a, b);
}

/** 천 단위 쉼표 — 1,234 · 1,234.5 */
export function num(n: number): string {
  return NUM.format(n);
}

const DEC = new Map<string, Intl.NumberFormat>();
/** 소수가 있는 수 — 쉼표 + 소수 max 자리까지(min 자리는 채움). 부동소수 오차(0.1+0.2)는 12자리에서 정리 */
export function dec(n: number, max = 6, min = 0): string {
  const key = `${min}:${max}`;
  let f = DEC.get(key);
  if (!f) DEC.set(key, (f = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: min, maximumFractionDigits: max })));
  return f.format(Number(n.toPrecision(12)));
}

const SIG = new Intl.NumberFormat("ko-KR", { maximumSignificantDigits: 3 });
/** 유효 숫자 3자리 — 확률처럼 아주 작은 값도(0.000413) 지수 표기 없이 */
export const sig3 = (n: number) => SIG.format(n);

/** 재생·걸린 시간 — 3:05 · 1:02:03(초) */
export function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** 날짜 2026-11-21 — 달력·하루 단위 기록의 열쇠(toISOString 은 UTC 라 새벽에 하루 어긋난다) */
export function ymd(d: When = new Date()): string {
  const t = toDate(d);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

/** 달 2026-11 */
export function ym(d: When = new Date()): string {
  const t = toDate(d);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}`;
}

/** 짧은 날짜 11-21 */
export function md(d: When): string {
  const t = toDate(d);
  return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

/** 시각 14:05(24시간) */
export function hm(d: When): string {
  const t = toDate(d);
  return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

/** 정확한 시각 2026-11-21 14:05 — 자세히 보기·마우스를 올렸을 때 */
export function dateTime(d: When): string {
  return `${ymd(d)} ${hm(d)}`;
}

/** 요일 한 글자 — 금 */
export function weekday(d: When): string {
  return WEEKDAYS[toDate(d).getDay()];
}

/** 읽는 날짜 11월 21일 (금) — 해가 다르면 2025년 11월 21일 (금) */
export function dayText(d: When): string {
  const t = toDate(d);
  const year = t.getFullYear() === new Date().getFullYear() ? "" : `${t.getFullYear()}년 `;
  return `${year}${t.getMonth() + 1}월 ${t.getDate()}일 (${WEEKDAYS[t.getDay()]})`;
}

/** 파일 크기 — 512 B · 3.4 MB · 120 GB(1024 단위, 100 넘으면 소수점 없이) */
export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}
