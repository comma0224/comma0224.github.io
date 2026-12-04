"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const WATTS = [500, 600, 700, 800, 1000, 1200];

// 초 → '2분 30초'
function mmss(total: number) {
  const s = Math.round(total);
  const m = Math.floor(s / 60);
  return m ? `${m}분${s % 60 ? ` ${s % 60}초` : ""}` : `${s}초`;
}

export function MicrowaveTool() {
  const [min, setMin] = useState("2");
  const [sec, setSec] = useState("");
  const [from, setFrom] = useState("1000");
  const [to, setTo] = useState("700");
  const seconds = (toAmount(min) ?? 0) * 60 + (toAmount(sec) ?? 0);
  const fw = toAmount(from);
  const tw = toAmount(to);
  const convert = (w: number) => (seconds * (fw ?? 0)) / w;

  return (
    <Columns>
      <Section title="포장지 표시">
        <FieldGrid>
          <Labeled label="조리 시간">
            <span className="flex gap-inline">
              <AmountInput aria-label="분" unit="분" value={min} onValue={setMin} />
              <AmountInput aria-label="초" unit="초" value={sec} onValue={setSec} />
            </span>
          </Labeled>
          <Labeled label="표시 와트"><AmountInput unit="W" value={from} onValue={setFrom} /></Labeled>
        </FieldGrid>
        <Labeled label="내 전자레인지">
          <div className="flex flex-wrap items-center gap-tight">
            {WATTS.map((w) => (
              <Button key={w} size="sm" variant="outline" aria-pressed={to === String(w)} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => setTo(String(w))}>{w}W</Button>
            ))}
            <AmountInput aria-label="내 전자레인지 와트" unit="W" className="w-20" value={to} onValue={setTo} />
          </div>
        </Labeled>
      </Section>
      <Section title="결과">
        {seconds > 0 && fw && tw ? (
          <>
            <Headline label={`${tw}W 로 돌릴 시간`} value={mmss(convert(tw))} sub={`${fw}W ${mmss(seconds)} 기준`} />
            <ul className="flex flex-col divide-y rounded-md border text-sm">
              {WATTS.map((w) => (
                <li key={w} className={cn("flex justify-between px-group py-tight tabular-nums", w === tw && "bg-primary-soft font-semibold text-primary-text")}>
                  <span>{w}W</span>
                  <span className="font-mono">{mmss(convert(w))}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Section>
    </Columns>
  );
}
