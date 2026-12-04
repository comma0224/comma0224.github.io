// 날짜 계산 — 'YYYY-MM-DD' 를 UTC 자정으로 다뤄 서머타임·시간대 영향 없이 일 단위로 센다(날짜를 다루는 도구들이 같이 쓴다)
import { num } from "./format";

const DAY = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export type Unit = 'day' | 'week' | 'month' | 'year';

export function parseDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const time = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(time) ? null : time;
}

export function toDateString(time: number) {
  return new Date(time).toISOString().slice(0, 10);
}

// 브라우저 시간대 기준 오늘
export function localToday(now: number) {
  const d = new Date(now);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

export function formatDate(time: number) {
  const d = new Date(time);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAYS[d.getUTCDay()]})`;
}

export const daysBetween = (from: number, to: number) => Math.round((to - from) / DAY);

// 달력 기준 차이 — 몇 년 몇 개월 며칠 (from ≤ to)
export function calendarDiff(from: number, to: number) {
  const a = new Date(from);
  const b = new Date(to);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (addMonths(from, months) > to) months--;
  const days = daysBetween(addMonths(from, months), to);
  return { years: Math.floor(months / 12), months: months % 12, days };
}

// 1월 31일 + 1개월 = 2월 말일 (없는 날은 그 달 말일)
function addMonths(time: number, months: number) {
  const d = new Date(time);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), last));
  return target.getTime();
}

export function addDate(time: number, amount: number, unit: Unit) {
  if (unit === 'day') return time + amount * DAY;
  if (unit === 'week') return time + amount * 7 * DAY;
  return addMonths(time, unit === 'month' ? amount : amount * 12);
}

export function dDayLabel(days: number) {
  if (days === 0) return 'D-Day';
  return days > 0 ? `D-${num(days)}` : `D+${num(-days)}`;
}

// 만 나이 — 생일(월·일)이 지나야 한 살 (2월 29일생은 평년엔 3월 1일에)
export function ageOf(birth: number, base: number) {
  const b = new Date(birth);
  const t = new Date(base);
  const passed = t.getUTCMonth() > b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() >= b.getUTCDate());
  const year = t.getUTCFullYear() - b.getUTCFullYear();
  return { full: year - (passed ? 0 : 1), year, counting: year + 1 };
}

export function nextBirthday(birth: number, base: number) {
  const b = new Date(birth);
  for (let y = new Date(base).getUTCFullYear(); ; y++) {
    let time = Date.UTC(y, b.getUTCMonth(), b.getUTCDate());
    if (new Date(time).getUTCMonth() !== b.getUTCMonth()) time = Date.UTC(y, 2, 1); // 평년 2월 29일 → 3월 1일
    if (time >= base) return time;
  }
}

// 그 주 목요일 — 주(월~일)가 어느 해·달에 속하는지는 목요일이 있는 쪽으로 정함 (ISO 8601)
function thursdayOf(time: number) {
  const day = (new Date(time).getUTCDay() + 6) % 7; // 월 0 … 일 6
  return time + (3 - day) * DAY;
}

// 주차 — 올해 몇 주차(ISO, 월요일 시작), 그 달 몇째 주, 그 주 월~일, 올해 며칠째
export function weekInfo(time: number) {
  const thu = new Date(thursdayOf(time));
  const year = thu.getUTCFullYear();
  const week = Math.floor(daysBetween(Date.UTC(year, 0, 1), thu.getTime()) / 7) + 1;
  const monday = thu.getTime() - 3 * DAY;
  const d = new Date(time);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return {
    year,
    week,
    month: thu.getUTCMonth() + 1,
    monthWeek: Math.ceil(thu.getUTCDate() / 7),
    monday,
    sunday: monday + 6 * DAY,
    dayOfYear: daysBetween(yearStart, time) + 1,
    daysInYear: daysBetween(yearStart, Date.UTC(d.getUTCFullYear() + 1, 0, 1)),
  };
}

