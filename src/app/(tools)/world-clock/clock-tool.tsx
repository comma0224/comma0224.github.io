"use client";

import { useState } from "react";
import { DateField, TimeField } from "@/components/date-time";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { localValue, useNow } from "@/lib/local-value";
import { CITIES, cityName, formatDiff, formatOffset, offsetMinutes, timeToZoned, zonedToTime } from "./zones";

const DEFAULT_ZONES = ["Asia/Seoul", "UTC", "America/New_York", "Europe/London", "Asia/Tokyo"];
const zonesStore = localValue<string[]>("world-clock:zones", DEFAULT_ZONES, (v) => (Array.isArray(v) && v.every((z) => CITIES.some((c) => c.tz === z)) ? v : undefined));
const DAY_NAMES = ["그제", "어제", "", "내일", "모레"];
const CITY_OPTIONS = CITIES.map((c) => ({ value: c.tz as string, label: c.name }));

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string, kind: "time" | "sec" | "day") {
  const key = `${tz}|${kind}`;
  let f = fmtCache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("ko-KR", kind === "day"
      ? { timeZone: tz, month: "long", day: "numeric", weekday: "short" }
      : { timeZone: tz, hour: "2-digit", minute: "2-digit", second: kind === "sec" ? "2-digit" : undefined, hourCycle: "h23" });
    fmtCache.set(key, f);
  }
  return f;
}
/** 그 시간대의 날짜 번호 — 기준 도시와 날짜가 다른지 */
const dayNumber = (time: number, tz: string) => Math.floor((time + offsetMinutes(tz, time) * 60000) / 86_400_000);

export function ClockTool() {
  const now = useNow(1000);
  const zones = zonesStore.use();
  const [base, setBase] = useState("Asia/Seoul");
  const [date, setDate] = useState("");
  const [hm, setHm] = useState("");
  const [adding, setAdding] = useState("-");

  const fixed = date ? zonedToTime(`${date}T${hm || "00:00"}`, base) : null;
  const time = fixed ?? now;
  const choices = [{ value: "-", label: "도시 고르기" }, ...CITY_OPTIONS.filter((c) => !zones.includes(c.value))];

  return (
    <div className="flex flex-col gap-group">
      <Section title="시각 변환" action={<Button size="sm" variant="ghost" disabled={!date} onClick={() => (setDate(""), setHm(""))}>지금으로</Button>}>
        <div className="flex flex-wrap items-end gap-group">
          <Labeled label="기준 도시">
            <Pick className="w-48" options={CITY_OPTIONS} value={base} onChange={(tz) => {
              // 넣은 시각은 새 기준 도시의 같은 순간으로 옮긴다
              if (fixed !== null) {
                const z = timeToZoned(fixed, tz);
                setDate(z.slice(0, 10));
                setHm(z.slice(11, 16));
              }
              setBase(tz);
            }} />
          </Labeled>
          <DateField label="날짜" value={date} onChange={setDate} />
          <TimeField label="시각" value={hm} onChange={setHm} />
        </div>
      </Section>
      <Section title={fixed !== null ? "변환한 시각" : "지금 시각"}>
        <ul className="flex flex-col divide-y rounded-md border">
          {[base, ...zones.filter((z) => z !== base)].map((tz) => {
            const off = time === null ? 0 : offsetMinutes(tz, time);
            const dayDiff = time === null ? 0 : dayNumber(time, tz) - dayNumber(time, base);
            const isBase = tz === base;
            return (
              <li key={tz} className="flex items-center gap-group px-group py-inline">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-inline text-sm font-medium">{cityName(tz)}{isBase && <Badge variant="outline">기준</Badge>}</span>
                  <span className="text-xs text-muted-foreground">{time === null ? "-" : `${formatOffset(off)}${isBase ? "" : ` · ${formatDiff(off - offsetMinutes(base, time))}`}`}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-lg font-semibold tabular-nums">{time === null ? "--:--" : fmt(tz, fixed === null ? "sec" : "time").format(time)}</span>
                  <span className="text-xs text-muted-foreground">
                    {time === null ? "" : fmt(tz, "day").format(time)}
                    {dayDiff !== 0 && <span className="ml-tight font-medium text-primary-text">{DAY_NAMES[dayDiff + 2]}</span>}
                  </span>
                </div>
                {zones.includes(tz) ? <RemoveButton label={`${cityName(tz)} 빼기`} onClick={() => zonesStore.set(zones.filter((z) => z !== tz))} /> : <span className="size-7" />}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-inline">
          <Pick aria-label="더할 도시" className="w-48" options={choices} value={adding} onChange={setAdding} />
          <Button size="sm" variant="outline" disabled={adding === "-"} onClick={() => (zonesStore.set([...zones, adding]), setAdding("-"))}>추가</Button>
        </div>
      </Section>
    </div>
  );
}
