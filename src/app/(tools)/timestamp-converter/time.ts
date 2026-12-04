import { pad2 } from "@/lib/format";

// 자릿수로 단위를 짐작 — 10자리 초, 13자리 밀리초, 16자리 마이크로초, 19자리 나노초
const UNITS = [
  { max: 11, label: "초", toMs: (v: bigint) => Number(v) * 1000 },
  { max: 14, label: "밀리초", toMs: (v: bigint) => Number(v) },
  { max: 17, label: "마이크로초", toMs: (v: bigint) => Number(v / BigInt(1000)) },
  { max: 20, label: "나노초", toMs: (v: bigint) => Number(v / BigInt(1_000_000)) },
];

export function parseStamp(text: string) {
  const t = text.trim();
  if (!/^-?\d+$/.test(t)) return null;
  const unit = UNITS.find((u) => t.replace("-", "").length <= u.max);
  if (!unit) return null;
  const ms = unit.toMs(BigInt(t));
  return Number.isNaN(new Date(ms).getTime()) ? null : { ms, unit: unit.label };
}

export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const ms3 = (n: number) => (n < 10 ? "00" : n < 100 ? "0" : "") + n;

/** 이 기기 시간대로 'YYYY-MM-DD HH:MM:SS.mmm' */
export function localText(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${ms3(d.getMilliseconds())}`;
}

export function relative(ms: number, now: number) {
  const diff = ms - now;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31_536_000_000], ["month", 2_592_000_000], ["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000], ["second", 1000]];
  const [unit, size] = units.find(([, s]) => abs >= s) ?? ["second", 1000];
  return new Intl.RelativeTimeFormat("ko", { numeric: "auto" }).format(Math.round(diff / size), unit);
}

/**
 * 날짜 글자 → ms. 'YYYY-MM-DD[ T]HH:MM[:SS[.mmm]]' 는 고른 시간대(local·utc)로 읽고,
 * 끝에 Z·+09:00 이 붙은 ISO 는 그 시간대 그대로. 시각을 빼면 0시
 */
export function parseDate(text: string, zone: "local" | "utc") {
  const t = text.trim();
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/.exec(t);
  if (m) {
    const [y, mo, d, h = "0", mi = "0", s = "0", f = "0"] = m.slice(1);
    const a = [Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s), Number(f.padEnd(3, "0"))] as const;
    const ms = zone === "utc" ? Date.UTC(...a) : new Date(...a).getTime();
    // 2월 30일처럼 넘친 날짜는 받지 않는다(Date 는 3월 2일로 넘겨 버린다)
    const back = new Date(ms);
    const day = zone === "utc" ? back.getUTCDate() : back.getDate();
    return day === a[2] ? ms : null;
  }
  if (/^\d{4}-\d{2}-\d{2}T.+(Z|[+-]\d{2}:?\d{2})$/.test(t)) {
    const ms = Date.parse(t);
    return Number.isNaN(ms) ? null : ms;
  }
  return null;
}
