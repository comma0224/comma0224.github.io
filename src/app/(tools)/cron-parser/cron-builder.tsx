"use client";

import { useState } from "react";
import { IntInput } from "@/components/kit/int-input";
import { Pick } from "@/components/kit/pick";
import { Button } from "@/components/ui/button";
import { WEEKDAY_KO } from "./cron";

type Kind = "minutes" | "hourly" | "daily" | "weekly" | "monthly";
const KINDS = [
  { value: "minutes", label: "N분마다" },
  { value: "hourly", label: "매시간" },
  { value: "daily", label: "매일" },
  { value: "weekly", label: "매주" },
  { value: "monthly", label: "매월" },
] as const;

interface State {
  kind: Kind;
  every: number;
  minute: number;
  hour: number;
  days: number[];
  date: number;
}

/** [1,2,3,5] → '1-3,5' */
function ranges(days: number[]) {
  const s = [...days].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (s[j + 1] === s[j] + 1) j++;
    out.push(j - i >= 2 ? `${s[i]}-${s[j]}` : s.slice(i, j + 1).join(","));
    i = j;
  }
  return out.join(",");
}

function build(s: State) {
  if (s.kind === "minutes") return `*/${s.every} * * * *`;
  if (s.kind === "hourly") return `${s.minute} * * * *`;
  if (s.kind === "daily") return `${s.minute} ${s.hour} * * *`;
  if (s.kind === "weekly") return `${s.minute} ${s.hour} * * ${s.days.length ? ranges(s.days) : "*"}`;
  return `${s.minute} ${s.hour} ${s.date} * *`;
}

/** 고르는 대로 Cron 식을 만들어 입력칸에 넣는다 */
export function CronBuilder({ onBuild }: { onBuild: (expr: string) => void }) {
  const [s, setS] = useState<State>({ kind: "weekly", every: 5, minute: 0, hour: 9, days: [1, 2, 3, 4, 5], date: 1 });
  const update = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    setS(next);
    onBuild(build(next));
  };
  const field = (key: "every" | "minute" | "hour" | "date", unit: string, min: number, max: number) => (
    <label className="flex items-center gap-tight text-sm">
      <IntInput aria-label={unit} value={s[key]} onChange={(v) => update({ [key]: v })} min={min} max={max} className="w-14" />
      {unit}
    </label>
  );
  return (
    <div className="flex flex-col gap-inline">
      <div className="flex flex-wrap items-center gap-inline">
        <Pick aria-label="주기" options={KINDS} value={s.kind} onChange={(kind) => update({ kind })} className="w-28" />
        {s.kind === "minutes" && field("every", "분마다", 1, 59)}
        {s.kind === "monthly" && field("date", "일", 1, 31)}
        {s.kind !== "minutes" && s.kind !== "hourly" && field("hour", "시", 0, 23)}
        {s.kind !== "minutes" && field("minute", "분", 0, 59)}
      </div>
      {s.kind === "weekly" && (
        <div className="flex flex-wrap gap-tight">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <Button
              key={d}
              size="sm"
              variant="outline"
              aria-pressed={s.days.includes(d)}
              className="w-8 aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
              onClick={() => update({ days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d] })}
            >
              {WEEKDAY_KO[d]}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
