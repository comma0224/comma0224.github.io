"use client";

import { useEffect, useRef } from "react";
import { DateField, TimeField } from "@/components/date-time";
import { Columns } from "@/components/kit/columns";
import { Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { beep } from "@/lib/beep";
import { dateTime, pad2, weekday, ymd } from "@/lib/format";
import { localValue, readFields, useNow } from "@/lib/local-value";

const DEFAULT = { label: "퇴근", date: "", time: "18:00" }; // date 가 비면 오늘
const store = localValue("countdown:target", DEFAULT, readFields(DEFAULT));
const MAX_DELAY = 2 ** 31 - 1; // setTimeout 최대(약 24.8일)

function targetTime(t: typeof DEFAULT, today: string) {
  const date = t.date || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(t.time)) return null;
  const time = new Date(`${date}T${t.time}`).getTime();
  return Number.isNaN(time) ? null : time;
}
function split(ms: number) {
  const s = Math.floor(Math.abs(ms) / 1000);
  return { days: Math.floor(s / 86400), hms: `${pad2(Math.floor(s / 3600) % 24)}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}` };
}
const PRESETS: [string, (now: Date) => typeof DEFAULT][] = [
  ["오늘 18시", (now) => ({ label: "퇴근", date: ymd(now), time: "18:00" })],
  ["오늘 자정", (now) => ({ label: "자정", date: ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)), time: "00:00" })],
  ["새해", (now) => ({ label: `${now.getFullYear() + 1}년 새해`, date: `${now.getFullYear() + 1}-01-01`, time: "00:00" })],
];

export function CountdownTool() {
  const target = store.use();
  const now = useNow(200);
  const box = useRef<HTMLDivElement>(null);
  const today = now === null ? "" : ymd(now);
  const at = now === null ? null : targetTime(target, today);
  const left = at === null || now === null ? null : at - now;
  const shown = left === null ? null : split(left);
  const update = (patch: Partial<typeof DEFAULT>) => store.set({ ...target, ...patch });

  // 그 시각에 한 번 울린다 — 24.8일보다 멀면 그때 다시 잡는다
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const plan = () => {
      const t = targetTime(target, ymd(Date.now()));
      const ms = t === null ? 0 : t - Date.now();
      if (ms <= 0) return;
      id = setTimeout(ms > MAX_DELAY ? plan : () => {
        beep();
        toast(`${target.label.trim() ? `${target.label.trim()} ` : ""}시간이 됐어요`);
      }, Math.min(ms, MAX_DELAY));
    };
    plan();
    return () => clearTimeout(id);
  }, [target]);

  return (
    <Columns>
      <Section title="목표">
        <div className="flex flex-wrap gap-tight">
          {PRESETS.map(([label, make]) => <Button key={label} size="sm" variant="outline" onClick={() => store.set(make(new Date()))}>{label}</Button>)}
        </div>
        <Labeled label="이름"><Input className="h-8 max-w-60" maxLength={30} value={target.label} placeholder="시험, 여행" onChange={(e) => update({ label: e.target.value })} /></Labeled>
        <div className="flex flex-wrap gap-group">
          <DateField label="날짜" value={target.date || today} onChange={(date) => update({ date })} />
          <TimeField label="시각" value={target.time} onChange={(time) => update({ time })} />
        </div>
      </Section>
      <Section title="남은 시간" action={<Button size="sm" variant="outline" disabled={!shown} onClick={() => box.current?.requestFullscreen?.().catch(() => {})}>전체 화면</Button>}>
        {/* 글자 크기는 상자 폭 기준(cqw) — 전체 화면에서도 같은 비율 */}
        <div ref={box} className="@container flex flex-col items-center justify-center gap-[1cqw] rounded-md border bg-background p-group text-center">
          <span className="text-[max(14px,3cqw)] text-muted-foreground">{target.label.trim() || "목표"}{left !== null && left <= 0 ? "에서 지난 시간" : "까지"}</span>
          <span className="font-mono text-[max(28px,12cqw)] leading-none font-semibold tabular-nums">{shown ? (shown.days ? `${shown.days}일 ${shown.hms}` : shown.hms) : "--:--:--"}</span>
          <span className="text-[max(12px,2cqw)] text-muted-foreground tabular-nums">{at === null ? "-" : `${dateTime(at)} (${weekday(at)})`}</span>
        </div>
      </Section>
    </Columns>
  );
}
