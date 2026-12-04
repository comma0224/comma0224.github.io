import { dec, pad2 } from "@/lib/format";

export const DAY_MIN = 24 * 60;

/** '09:30' → 570분 */
export const toMinutes = (hhmm: string) => (/^\d{2}:\d{2}$/.test(hhmm) ? Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) : null);

/** 초 → '8시간 5분 3초'(0 인 단위는 뺌) */
export function korean(sec: number) {
  const s = Math.abs(Math.round(sec));
  const text = ([[Math.floor(s / 3600), "시간"], [Math.floor((s % 3600) / 60), "분"], [s % 60, "초"]] as const)
    .filter(([v]) => v).map(([v, u]) => `${v}${u}`).join(" ");
  return (sec < 0 ? "−" : "") + (text || "0분");
}

/** 초 → '8:05:03' */
export function clock(sec: number) {
  const s = Math.abs(Math.round(sec));
  return `${sec < 0 ? "-" : ""}${Math.floor(s / 3600)}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
}

/** 한 줄 → 초. '1:30' · '1:30:15' · '1시간 30분' · '45분' · '90'(숫자만은 분) · 앞에 - 면 빼기 */
export function parseDuration(line: string): number | null {
  const text = line.trim().replace(/\s+/g, "").replace(/^−/, "-");
  const neg = text.startsWith("-");
  const body = neg ? text.slice(1) : text;
  if (!body) return null;
  let sec: number | null = null;
  const colon = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(body);
  const word = /^(?:(\d+(?:\.\d+)?)시간)?(?:(\d+(?:\.\d+)?)분)?(?:(\d+(?:\.\d+)?)초)?$/.exec(body);
  if (colon) sec = Number(colon[1]) * 3600 + Number(colon[2]) * 60 + Number(colon[3] ?? 0);
  else if (/^\d+(?:\.\d+)?$/.test(body)) sec = Number(body) * 60;
  else if (word) sec = Number(word[1] ?? 0) * 3600 + Number(word[2] ?? 0) * 60 + Number(word[3] ?? 0);
  return sec === null ? null : neg ? -sec : sec;
}

export const hoursRows = (sec: number): [string, string][] => [
  ["시:분:초", clock(sec)],
  ["소수 시간", `${(sec / 3600).toFixed(2)}시간`],
  ["분으로", `${dec(sec / 60, 1)}분`],
];
