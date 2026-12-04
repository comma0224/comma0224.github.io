// 날짜 계산 — '오늘'은 사는 곳 날짜를 UTC 자정 값으로 둔다(하루를 더해도 시간대·서머타임에 안 흔들리게). 레벨업·심볼 계산이 쓴다.
// 메이플 주간(목요일 0시 초기화) 계산은 모두 이 파일에 — 날짜 글자('2026-11-21')로 쓰는 기록·플랜도 여기 것을 쓴다(기준이 바뀌면 한 곳)
import { ymd } from "@/lib/format";

export const DAY = 86_400_000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 사는 곳 오늘 → UTC 자정 값 */
export function localToday(now: number) {
  const d = new Date(now);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/** '2026년 11월 19일 (목)' */
export function formatDay(day: number) {
  const d = new Date(day);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WEEKDAYS[d.getUTCDay()]})`;
}

export const daysBetween = (from: number, to: number) => Math.round((to - from) / DAY);

/** 그 요일(0 일 ~ 6 토)이 이번 주 초기화(목요일)에서 며칠 지났나 — 주간 계산의 기준은 이 한 줄 */
const sinceReset = (weekday: number) => (weekday - 4 + 7) % 7;

/** 그 날이 든 주의 목요일(메이플 주간 초기화) */
export function thursdayOf(day: number) {
  return day - sinceReset(new Date(day).getUTCDay()) * DAY;
}

/** 날짜 글자로 — 그 날짜가 든 주의 목요일 */
export function weekOf(day: string) {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - sinceReset(d.getDay()));
  return ymd(d);
}

export function addDays(day: string, days: number) {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + days);
  return ymd(d);
}

/** 그때부터 다음 초기화까지 날 수 1~7(목요일이면 7) */
export const toResetOf = (t: number) => 7 - sinceReset(new Date(t).getDay());
