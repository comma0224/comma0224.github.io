import { pad2 } from "@/lib/format";

// 도시 → IANA 시간대 (서머타임은 Intl 이 알아서 반영)
export const CITIES = [
  { tz: "Asia/Seoul", name: "서울" },
  { tz: "Asia/Tokyo", name: "도쿄" },
  { tz: "Asia/Shanghai", name: "베이징·상하이" },
  { tz: "Asia/Hong_Kong", name: "홍콩" },
  { tz: "Asia/Taipei", name: "타이베이" },
  { tz: "Asia/Singapore", name: "싱가포르" },
  { tz: "Asia/Bangkok", name: "방콕" },
  { tz: "Asia/Ho_Chi_Minh", name: "호찌민" },
  { tz: "Asia/Manila", name: "마닐라" },
  { tz: "Asia/Jakarta", name: "자카르타" },
  { tz: "Asia/Kolkata", name: "뉴델리·뭄바이" },
  { tz: "Asia/Dubai", name: "두바이" },
  { tz: "Europe/Istanbul", name: "이스탄불" },
  { tz: "Europe/Moscow", name: "모스크바" },
  { tz: "Europe/London", name: "런던" },
  { tz: "Europe/Paris", name: "파리" },
  { tz: "Europe/Berlin", name: "베를린" },
  { tz: "Europe/Madrid", name: "마드리드" },
  { tz: "Europe/Rome", name: "로마" },
  { tz: "Africa/Cairo", name: "카이로" },
  { tz: "America/New_York", name: "뉴욕" },
  { tz: "America/Toronto", name: "토론토" },
  { tz: "America/Chicago", name: "시카고" },
  { tz: "America/Denver", name: "덴버" },
  { tz: "America/Los_Angeles", name: "LA·샌프란시스코" },
  { tz: "America/Vancouver", name: "밴쿠버" },
  { tz: "America/Anchorage", name: "앵커리지" },
  { tz: "Pacific/Honolulu", name: "호놀룰루" },
  { tz: "America/Mexico_City", name: "멕시코시티" },
  { tz: "America/Sao_Paulo", name: "상파울루" },
  { tz: "America/Argentina/Buenos_Aires", name: "부에노스아이레스" },
  { tz: "Australia/Sydney", name: "시드니" },
  { tz: "Australia/Perth", name: "퍼스" },
  { tz: "Pacific/Auckland", name: "오클랜드" },
  { tz: "Pacific/Guam", name: "괌" },
  { tz: "UTC", name: "UTC" },
] as const;

export const cityName = (tz: string) => CITIES.find((c) => c.tz === tz)?.name ?? tz;

// 그 시각의 그 시간대 UTC 와의 차이(분) — 벽시계 시각을 UTC 로 읽은 값과 실제 시각의 차
export function offsetMinutes(tz: string, time: number) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
      .formatToParts(time)
      .map((p) => [p.type, Number(p.value)]),
  );
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return Math.round((wall - Math.floor(time / 1000) * 1000) / 60000);
}

// "YYYY-MM-DDTHH:mm" (그 시간대의 벽시계 시각) → 실제 시각(ms). 서머타임 경계는 두 번 맞춰 봄
export function zonedToTime(value: string, tz: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const wall = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  let time = wall - offsetMinutes(tz, wall) * 60000;
  time = wall - offsetMinutes(tz, time) * 60000;
  return time;
}

// 실제 시각 → 그 시간대의 "YYYY-MM-DDTHH:mm" (입력칸 값)
export function timeToZoned(time: number, tz: string) {
  return new Date(time + offsetMinutes(tz, time) * 60000).toISOString().slice(0, 16);
}

export function formatOffset(minutes: number) {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${pad2(m)}` : ""}`;
}

// 기준과의 시차 — "+9시간", "-30분", "같음"
export function formatDiff(minutes: number) {
  if (minutes === 0) return "같은 시각";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h ? `${h}시간` : ""}${m ? ` ${m}분` : ""}`.replace(/^([+-]) /, "$1");
}
