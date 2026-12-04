// 양력 ↔ 음력 — 한국천문연구원 기준 표(korean-lunar-calendar, 음력 1000-01-01 ~ 2050-11-18). 표가 커서 쓰는 화면에서만 불러온다
import KoreanLunarCalendar from "korean-lunar-calendar";

export interface Ymd { year: number; month: number; day: number }
export interface LunarDate extends Ymd { leap: boolean }
export interface Converted {
  solar: Ymd;
  lunar: LunarDate;
  gapja: { year: string; month: string; day: string };
}

function read(c: KoreanLunarCalendar): Converted {
  const s = c.getSolarCalendar();
  const l = c.getLunarCalendar();
  const g = c.getKoreanGapja();
  return {
    solar: { year: s.year, month: s.month, day: s.day },
    lunar: { year: l.year, month: l.month, day: l.day, leap: !!l.intercalation },
    gapja: { year: g.year, month: g.month, day: g.day },
  };
}

export function fromSolar(year: number, month: number, day: number): Converted | null {
  const c = new KoreanLunarCalendar();
  return c.setSolarDate(year, month, day) ? read(c) : null;
}

export function fromLunar({ year, month, day, leap }: LunarDate): Converted | null {
  const c = new KoreanLunarCalendar();
  return c.setLunarDate(year, month, day, leap) ? read(c) : null;
}

/** 그해 음력 월·일의 양력 날짜 — 30일이 없는 작은달이면 29일로(보통 이렇게 지냄) */
export function lunarInYear(year: number, month: number, day: number) {
  const exact = fromLunar({ year, month, day, leap: false });
  if (exact) return { ...exact, shifted: false };
  if (day !== 30) return null;
  const prev = fromLunar({ year, month, day: 29, leap: false });
  return prev ? { ...prev, shifted: true } : null;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
export const solarLabel = ({ year, month, day }: Ymd) => `${year}년 ${month}월 ${day}일 (${WEEKDAYS[new Date(year, month - 1, day).getDay()]})`;
export const lunarLabel = ({ year, month, day, leap }: LunarDate) => `${year}년 ${leap ? "윤" : ""}${month}월 ${day}일`;
