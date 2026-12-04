"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { contrastRatio, formats, parseColor, toHex6 } from "@/lib/color";

// 대비 확인용 글자색 — 고른 색 위에 올리는 흰·검정(디자인 토큰이 아니라 검사 기준값)
const SAMPLES = [{ fg: "#ffffff", label: "흰 글자" }, { fg: "#000000", label: "검은 글자" }];

function grade(ratio: number) {
  if (ratio >= 7) return { label: "AAA", variant: "default" as const };
  if (ratio >= 4.5) return { label: "AA", variant: "default" as const };
  if (ratio >= 3) return { label: "큰 글자만", variant: "outline" as const };
  return { label: "부족", variant: "destructive" as const };
}

export function ColorTool() {
  const [input, setInput] = useState("#7C5BEF");
  const color = parseColor(input);
  const hex = color ? toHex6(color) : "#000000";

  return (
    <Columns>
      <Section title="입력">
        <div className="flex items-center gap-inline">
          <input type="color" aria-label="색 고르기" value={hex} onChange={(e) => setInput(e.target.value.toUpperCase())}
            className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-transparent" />
          <Input aria-label="색 코드" spellCheck={false} className="font-mono" placeholder="#7C5BEF · rgb() · hsl()" value={input} onChange={(e) => setInput(e.target.value)} />
        </div>
        {input.trim() && !color && <p className="text-xs text-danger">알 수 없는 형식이에요.. HEX·rgb()·hsl() 로 적어 주세요</p>}
        {color && (
          <div className="grid grid-cols-2 gap-inline">
            {SAMPLES.map(({ fg, label }) => {
              const ratio = contrastRatio(hex, fg);
              const g = grade(ratio);
              return (
                <div key={fg} className="flex flex-col gap-tight">
                  <div className="flex h-24 items-center justify-center rounded-md border text-base font-semibold" style={{ backgroundColor: hex, color: fg }}>{label} Aa</div>
                  <div className="flex items-center gap-inline text-xs text-muted-foreground">
                    <span className="font-mono tabular-nums">{ratio.toFixed(2)}:1</span>
                    <Badge variant={g.variant}>{g.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>
      <Section title="결과">{color && <CopyRows rows={formats(color).map(({ label, value }) => [label, value] as const)} />}</Section>
    </Columns>
  );
}
