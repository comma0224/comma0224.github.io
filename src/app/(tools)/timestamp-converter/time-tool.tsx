"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows as Rows } from "@/components/kit/copy-rows";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNow } from "@/lib/local-value";
import { localText, parseDate, parseStamp, relative, timeZone } from "./time";

const ZONES = [
  { value: "local", label: "이 기기" },
  { value: "utc", label: "UTC" },
] as const;

export function TimeTool() {
  const now = useNow(1000);
  const [stamp, setStamp] = useState("");
  const [date, setDate] = useState("");
  const [zone, setZone] = useState<"local" | "utc">("local");

  const parsed = parseStamp(stamp);
  const dateMs = date.trim() ? parseDate(date, zone) : null;

  return (
    <div className="flex flex-col gap-group">
      <Section title="지금">
        {now !== null && (
          <Rows
            rows={[
              ["초", String(Math.floor(now / 1000))],
              ["밀리초", String(now)],
              [timeZone(), localText(now).slice(0, 19)],
            ]}
          />
        )}
      </Section>
      <Columns>
        <Section
          title="타임스탬프 → 날짜"
          action={
            <div className="flex items-center gap-tight">
              {parsed && <Badge variant="outline">{parsed.unit}</Badge>}
              <Button size="sm" variant="ghost" disabled={now === null} onClick={() => now !== null && setStamp(String(Math.floor(now / 1000)))}>지금</Button>
            </div>
          }
        >
          <Input aria-label="타임스탬프" inputMode="numeric" className="h-9 font-mono" placeholder="1760000000" value={stamp} onChange={(e) => setStamp(e.target.value.trim())} />
          {stamp && !parsed && <p className="text-sm text-danger">19자리까지의 숫자만 읽을 수 있어요..</p>}
          {parsed && (
            <Rows
              rows={[
                [timeZone(), localText(parsed.ms)],
                ["UTC", new Date(parsed.ms).toISOString().replace("T", " ").replace("Z", "")],
                ["ISO 8601", new Date(parsed.ms).toISOString()],
                ...(now === null ? [] : [["지금부터", relative(parsed.ms, now)] as [string, string]]),
              ]}
            />
          )}
        </Section>
        <Section
          title="날짜 → 타임스탬프"
          action={
            <div className="flex items-center gap-tight">
              <Segmented label="시간대" options={ZONES} value={zone} onChange={setZone} />
              <Button size="sm" variant="ghost" disabled={now === null} onClick={() => now !== null && setDate(zone === "utc" ? new Date(now).toISOString().slice(0, 19).replace("T", " ") : localText(now).slice(0, 19))}>지금</Button>
            </div>
          }
        >
          <Input aria-label="날짜" spellCheck={false} className="h-9 font-mono" placeholder="2026-12-05 14:30:00" value={date} onChange={(e) => setDate(e.target.value)} />
          {date.trim() && dateMs === null && <p className="text-sm text-danger">날짜 형식이 맞지 않아요.. 2026-12-05 14:30:00 처럼 적어 주세요</p>}
          {dateMs !== null && (
            <Rows
              rows={[
                ["초", String(Math.floor(dateMs / 1000))],
                ["밀리초", String(dateMs)],
                ["ISO 8601", new Date(dateMs).toISOString()],
              ]}
            />
          )}
        </Section>
      </Columns>
    </div>
  );
}
