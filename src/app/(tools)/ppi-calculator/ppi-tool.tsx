"use client";

import { useState } from "react";
import { AmountInput } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Chip } from "@/components/maple/chip";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { dec, num } from "@/lib/format";

// 화면 PPI — 해상도와 대각선 크기로 인치당 화소·화소 크기·실제 가로세로를 구한다

const PRESETS = [
  { label: '24" FHD', w: 1920, h: 1080, d: 24 },
  { label: '27" QHD', w: 2560, h: 1440, d: 27 },
  { label: '27" 4K', w: 3840, h: 2160, d: 27 },
  { label: '32" 4K', w: 3840, h: 2160, d: 32 },
  { label: '34" 울트라와이드', w: 3440, h: 1440, d: 34 },
  { label: '14" 노트북 2.8K', w: 2880, h: 1800, d: 14 },
  { label: '6.1" 휴대폰', w: 2556, h: 1179, d: 6.1 },
];

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export function PpiTool() {
  const [w, setW] = useState("2560");
  const [h, setH] = useState("1440");
  const [d, setD] = useState("27");
  const W = Number(w), H = Number(h), D = Number(d);
  const ok = W > 0 && H > 0 && D > 0;
  const diagPx = Math.hypot(W, H);
  const ppi = diagPx / D;
  const widthCm = (W / ppi) * 2.54;
  const heightCm = (H / ppi) * 2.54;
  const g = ok ? gcd(Math.round(W), Math.round(H)) : 1;

  return (
    <Columns>
      <Section title="화면">
        <div className="flex flex-wrap gap-tight">
          {PRESETS.map((p) => (
            <Chip key={p.label} on={W === p.w && H === p.h && D === p.d} onClick={() => { setW(String(p.w)); setH(String(p.h)); setD(String(p.d)); }}>{p.label}</Chip>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-inline">
          <Labeled label="가로"><AmountInput aria-label="가로 화소" value={w} onValue={setW} unit="px" /></Labeled>
          <Labeled label="세로"><AmountInput aria-label="세로 화소" value={h} onValue={setH} unit="px" /></Labeled>
          <Labeled label="대각선"><AmountInput aria-label="대각선 인치" value={d} onValue={setD} unit="인치" decimal /></Labeled>
        </div>
      </Section>
      <Section title="결과">
        {ok ? (
          <>
            <Headline label="PPI" value={dec(ppi, 1)} sub={`화소 하나 ${dec(25.4 / ppi, 4)} mm`} />
            <InfoList
              items={[
                ["화면 크기", `${dec(widthCm, 1)} × ${dec(heightCm, 1)} cm`],
                ["대각선", `${dec(D * 2.54, 1)} cm`],
                ["비율", `${num(Math.round(W) / g)} : ${num(Math.round(H) / g)} (${dec(W / H, 2)} : 1)`],
                ["전체 화소", `${num(Math.round(W * H))} (${dec((W * H) / 1e6, 2)} MP)`],
                ["2배 배율로 볼 때", `${num(Math.round(W / 2))} × ${num(Math.round(H / 2))}`],
              ]}
            />
          </>
        ) : (
          <EmptyState />
        )}
      </Section>
    </Columns>
  );
}
