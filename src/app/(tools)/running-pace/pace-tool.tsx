"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { dec, pad2 } from "@/lib/format";

type Mode = "pace" | "time" | "distance";
const MODES = [{ value: "pace", label: "페이스" }, { value: "time", label: "기록" }, { value: "distance", label: "거리" }] as const;
const RACES = [{ label: "5km", km: 5 }, { label: "10km", km: 10 }, { label: "하프", km: 21.0975 }, { label: "풀코스", km: 42.195 }];

/** 초 → '1:05:09' · '5:09' */
function clock(total: number) {
  const s = Math.round(total);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad2(m)}:${pad2(s % 60)}` : `${m}:${pad2(s % 60)}`;
}
const secondsOf = (parts: string[]) => parts.reduce((sum, p, i) => sum + (toAmount(p) ?? 0) * 60 ** (parts.length - 1 - i), 0);
const km = (n: number) => `${dec(n, 2)}km`;

export function PaceTool() {
  const [mode, setMode] = useState<Mode>("pace");
  const [distance, setDistance] = useState("10");
  const [time, setTime] = useState(["0", "55", "0"]);
  const [pace, setPace] = useState(["5", "30"]);

  const d = toAmount(distance) ?? 0;
  const t = secondsOf(time);
  const p = secondsOf(pace);
  const r = mode === "pace" ? (d > 0 && t > 0 ? { d, t, p: t / d } : null)
    : mode === "time" ? (d > 0 && p > 0 ? { d, p, t: d * p } : null)
    : t > 0 && p > 0 ? { t, p, d: t / p } : null;

  const parts = (label: string, units: string[], value: string[], set: (v: string[]) => void) => (
    <span className="flex items-center gap-tight">
      {units.map((unit, i) => <AmountInput key={unit} aria-label={`${label} ${unit}`} unit={unit} className="w-14" value={value[i]} placeholder="0" onValue={(v) => set(value.map((x, j) => (j === i ? v : x)))} />)}
    </span>
  );

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="구할 값" options={MODES} value={mode} onChange={setMode} />
        {mode !== "distance" && (
          <Labeled label="거리">
            <span className="flex flex-wrap items-center gap-inline">
              <AmountInput aria-label="거리" unit="km" decimal className="w-24" value={distance} onValue={setDistance} placeholder="0" />
              {RACES.map((race) => <Button key={race.label} size="sm" variant="outline" aria-pressed={d === race.km} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => setDistance(String(race.km))}>{race.label}</Button>)}
            </span>
          </Labeled>
        )}
        {mode !== "time" && <Labeled label="기록">{parts("기록", ["시간", "분", "초"], time, setTime)}</Labeled>}
        {mode !== "pace" && <Labeled label="페이스 (1km)">{parts("페이스", ["분", "초"], pace, setPace)}</Labeled>}
      </Section>
      <Section title="결과">
        {r && (
          <>
            <Headline label={mode === "pace" ? "페이스" : mode === "time" ? "예상 기록" : "달린 거리"} value={mode === "pace" ? `${clock(r.p)} /km` : mode === "time" ? clock(r.t) : km(r.d)} />
            <InfoList items={[["거리", km(r.d)], ["기록", clock(r.t)], ["페이스", `${clock(r.p)} /km`], ["속도", `${(3600 / r.p).toFixed(1)}km/h`]]} />
            <SimpleTable head={["같은 페이스로", "예상 기록"]} rows={RACES.map((race) => [race.label, <span key="t" className="font-mono tabular-nums">{clock(race.km * r.p)}</span>])} />
          </>
        )}
      </Section>
    </Columns>
  );
}
