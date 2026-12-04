// Cron 식 해석 — 리눅스 crontab(5칸)·Spring @Scheduled(6칸, 맨 앞 초) 형식

import { pad2 as pad } from "@/lib/format";

type Part =
  | { type: "all" }
  | { type: "value"; value: number }
  | { type: "range"; from: number; to: number }
  | { type: "step"; from: number; to: number; step: number; all: boolean; ranged: boolean };

interface FieldSpec {
  name: string;
  min: number;
  max: number;
  names?: string[];
}

export interface Field {
  parts: Part[];
  values: number[];
  all: boolean;
}

export interface Cron {
  second: Field;
  minute: Field;
  hour: Field;
  day: Field;
  month: Field;
  weekday: Field;
  hasSeconds: boolean;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
export const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

const SPECS: FieldSpec[] = [
  { name: "초", min: 0, max: 59 },
  { name: "분", min: 0, max: 59 },
  { name: "시", min: 0, max: 23 },
  { name: "일", min: 1, max: 31 },
  { name: "월", min: 1, max: 12, names: MONTHS },
  { name: "요일", min: 0, max: 7, names: DAYS },
];

const MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const fail = (message: string): never => {
  throw new Error(message);
};

function parseNumber(text: string, spec: FieldSpec) {
  const upper = text.toUpperCase();
  const named = spec.names?.indexOf(upper) ?? -1;
  // 이름(JAN, MON)은 월 1부터, 요일 0부터
  const value = named >= 0 ? named + (spec.name === "월" ? 1 : 0) : /^\d+$/.test(text) ? Number(text) : fail(`${spec.name} 칸의 "${text}" 를 알 수 없어요..`);
  if (value < spec.min || value > spec.max) fail(`${spec.name} 칸은 ${spec.min}~${spec.max} 사이여야 해요..`);
  return value;
}

function parseField(text: string, spec: FieldSpec): Field {
  const parts = text.split(",").map((token): Part => {
    if (token === "*" || token === "?") return { type: "all" };
    const [base, stepText] = token.split("/");
    if (stepText !== undefined) {
      const step = /^\d+$/.test(stepText) && Number(stepText) > 0 ? Number(stepText) : fail(`${spec.name} 칸의 간격 "${stepText}" 가 올바르지 않아요..`);
      if (base === "*") return { type: "step", from: spec.min, to: spec.max, step, all: true, ranged: false };
      const [a, b] = base.split("-");
      return { type: "step", from: parseNumber(a, spec), to: b === undefined ? spec.max : parseNumber(b, spec), step, all: false, ranged: b !== undefined };
    }
    if (token.includes("-")) {
      const [a, b] = token.split("-");
      const from = parseNumber(a, spec);
      const to = parseNumber(b, spec);
      if (from > to) fail(`${spec.name} 칸의 범위 "${token}" 는 앞 숫자가 더 커요..`);
      return { type: "range", from, to };
    }
    if (/#|^L$|^LW$|^\d+[LW]$/i.test(token)) fail("L·W·# 표현은 지원하지 않아요..");
    return { type: "value", value: parseNumber(token, spec) };
  });
  const set = new Set<number>();
  for (const p of parts) {
    if (p.type === "all") for (let v = spec.min; v <= spec.max; v++) set.add(v);
    else if (p.type === "value") set.add(p.value);
    else for (let v = p.from; v <= p.to; v += p.type === "step" ? p.step : 1) set.add(v);
  }
  // 요일 7 = 일요일(0)
  if (spec.name === "요일" && set.has(7)) {
    set.delete(7);
    set.add(0);
  }
  return { parts, values: [...set].sort((x, y) => x - y), all: parts.some((p) => p.type === "all") };
}

export function parseCron(expression: string): Cron {
  const text = MACROS[expression.trim().toLowerCase()] ?? expression.trim();
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length !== 5 && tokens.length !== 6) fail(`칸이 ${tokens.length}개예요.. 5칸(분 시 일 월 요일) 또는 6칸(초 분 시 일 월 요일)으로 적어 주세요.`);
  const hasSeconds = tokens.length === 6;
  const fields = (hasSeconds ? tokens : ["0", ...tokens]).map((t, i) => parseField(t, SPECS[i]));
  const [second, minute, hour, day, month, weekday] = fields;
  return { second, minute, hour, day, month, weekday, hasSeconds };
}

// ── 한국어 설명 ──
function describeParts(field: Field, unit: string, stepUnit = unit, format: (v: number) => string = String) {
  return field.parts
    .map((p) => {
      if (p.type === "value") return `${format(p.value)}${unit}`;
      if (p.type === "range") return `${format(p.from)}${unit}~${format(p.to)}${unit}`;
      if (p.type === "step") {
        if (p.all) return `${p.step}${stepUnit}마다`;
        return p.ranged ? `${format(p.from)}${unit}~${format(p.to)}${unit} ${p.step}${stepUnit}마다` : `${format(p.from)}${unit}부터 ${p.step}${stepUnit}마다`;
      }
      return "";
    })
    .join(", ");
}

const single = (f: Field) => f.parts.length === 1 && f.parts[0].type === "value";

function describeWeekday(field: Field) {
  const v = field.values.join(",");
  if (v === "1,2,3,4,5") return "평일(월~금)";
  if (v === "0,6") return "주말(토·일)";
  const name = (n: number) => WEEKDAY_KO[n % 7];
  if (field.parts.every((p) => p.type === "value")) return `${field.values.map(name).join("·")}요일`;
  return field.parts
    .map((p) => {
      if (p.type === "value") return `${name(p.value)}요일`;
      if (p.type === "range") return `${name(p.from)}~${name(p.to)}요일`;
      if (p.type === "step") return p.all ? `${p.step}일 간격 요일` : `${name(p.from)}요일부터 ${p.step}일 간격`;
      return "";
    })
    .join(", ");
}

export function describeCron(c: Cron) {
  // 날짜
  const date: string[] = [];
  if (!c.month.all) date.push(describeParts(c.month, "월", "개월"));
  // 매시간 도는 식은 "매일"을 붙이지 않음 (예: 5분마다)
  const hourly = c.hour.all || c.hour.parts.every((p) => p.type === "step" && p.all);
  if (c.day.all && c.weekday.all) date.push(c.month.all && hourly ? "" : "매일");
  else if (c.weekday.all) date.push(`${c.month.all ? "매월 " : ""}${describeParts(c.day, "일")}`);
  else if (c.day.all) {
    const weekday = describeWeekday(c.weekday);
    date.push(c.month.all && !weekday.includes("(") ? `매주 ${weekday}` : weekday);
  }
  // 날짜·요일을 둘 다 정하면 crontab 은 둘 중 하나, Spring 은 둘 다 맞아야 실행
  else date.push(c.hasSeconds ? `${describeParts(c.day, "일")}이면서 ${describeWeekday(c.weekday)}` : `${describeParts(c.day, "일")} 또는 ${describeWeekday(c.weekday)}`);

  // 시간
  let time: string;
  if (single(c.hour) && single(c.minute) && single(c.second)) {
    time = `${pad(c.hour.values[0])}:${pad(c.minute.values[0])}${c.second.values[0] ? `:${pad(c.second.values[0])}` : ""}`;
  } else {
    const secondText = c.second.all ? "매초" : single(c.second) && c.second.values[0] === 0 ? "" : describeParts(c.second, "초");
    const minuteText = c.minute.all ? (secondText ? "" : "매분") : describeParts(c.minute, "분");
    const minuteIsStep = c.minute.parts.every((p) => p.type === "step" && p.all);
    const hourText = c.hour.all ? (minuteText && !minuteIsStep && !c.minute.all ? "매시" : "") : describeParts(c.hour, "시", "시간");
    time = [hourText, minuteText, secondText].filter(Boolean).join(" ");
  }
  return [...date, time].filter(Boolean).join(" ");
}

// ── 다음 실행 시각 (브라우저 시간대) ──
export function nextRuns(c: Cron, from: number, count = 10) {
  const result: number[] = [];
  const start = new Date(from);
  const sets = { day: new Set(c.day.values), month: new Set(c.month.values), weekday: new Set(c.weekday.values) };
  const dayMatches = (d: Date) => {
    if (!sets.month.has(d.getMonth() + 1)) return false;
    const dom = sets.day.has(d.getDate());
    const dow = sets.weekday.has(d.getDay());
    if (c.day.all && c.weekday.all) return true;
    if (c.weekday.all) return dom;
    if (c.day.all) return dow;
    return c.hasSeconds ? dom && dow : dom || dow; // 둘 다 정하면 crontab 은 둘 중 하나, Spring(6칸)은 둘 다
  };
  // 최대 8년 (2월 29일 같은 드문 날짜 포함)
  for (let i = 0; i < 366 * 8 && result.length < count; i++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    if (!dayMatches(day)) continue;
    for (const h of c.hour.values) {
      for (const m of c.minute.values) {
        for (const s of c.second.values) {
          const t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, s).getTime();
          if (t > from && result.length < count) result.push(t);
        }
      }
      if (result.length >= count) break;
    }
  }
  return result;
}
