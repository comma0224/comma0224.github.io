"use client";

import { useState } from "react";
import { ColorField } from "@/components/color-field";
import { Check } from "@/components/form";
import { copyText, CopyButton } from "@/components/kit/copy-button";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Input } from "@/components/ui/input";
import { contrastRatio } from "@/lib/color";
import { makePalette, type Swatch } from "./palette";

type Format = "css" | "theme" | "json";
const FORMATS = [{ value: "css", label: "CSS 변수" }, { value: "theme", label: "Tailwind @theme" }, { value: "json", label: "JSON" }] as const;
const WHITE = "#ffffff";
const BLACK = "#000000";

function code(format: Format, name: string, list: Swatch[]) {
  if (format === "json") return JSON.stringify({ [name]: Object.fromEntries(list.map((s) => [s.step, s.hex])) }, null, 2);
  const lines = list.map((s) => `  --${format === "theme" ? "color-" : ""}${name}-${s.step}: ${s.hex};`).join("\n");
  return format === "theme" ? `@theme {\n${lines}\n}` : `:root {\n${lines}\n}`;
}

export function PaletteTool() {
  const [color, setColor] = useState("#7c5bef");
  const [name, setName] = useState("primary");
  const [keepBase, setKeepBase] = useState(true);
  const [format, setFormat] = useState<Format>("css");

  const palette = makePalette(color, keepBase);
  const varName = name.toLowerCase().replace(/[^a-z0-9-]/g, "") || "color";
  const output = code(format, varName, palette);

  return (
    <div className="flex flex-col gap-section">
      <Section title="기준색">
        <div className="flex flex-wrap items-end gap-group">
          <Labeled label="색"><ColorField label="기준색" value={color} onChange={setColor} /></Labeled>
          <Labeled label="이름"><Input className="max-w-40 font-mono" value={name} onChange={(e) => setName(e.target.value)} /></Labeled>
        </div>
        <Check checked={keepBase} onChange={setKeepBase}>기준색 그대로 넣기</Check>
      </Section>

      <Section title="팔레트">
        <ul className="grid grid-cols-3 gap-inline @xl:grid-cols-6 @5xl:grid-cols-11">
          {palette.map((s) => {
            const onWhite = contrastRatio(s.hex, WHITE);
            const onBlack = contrastRatio(s.hex, BLACK);
            return (
              <li key={s.step}>
                <button type="button" title={`${s.hex} 복사`} onClick={() => void copyText(s.hex)} className="flex w-full flex-col overflow-hidden rounded-md border text-left hover:border-muted-foreground">
                  {/* 칸 색·글자색은 만든 색 그대로 */}
                  <span className="flex h-14 items-end justify-between p-inline text-xs font-semibold" style={{ background: s.hex, color: onWhite >= onBlack ? WHITE : BLACK }}>
                    <span>Aa</span>
                    <span className="font-mono font-normal tabular-nums">{Math.max(onWhite, onBlack).toFixed(1)}</span>
                  </span>
                  <span className="flex flex-col px-inline py-tight">
                    <span className="text-xs font-semibold">{s.step}{s.base && keepBase ? " ◆" : ""}</span>
                    <span className="font-mono text-xs text-muted-foreground">{s.hex}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="코드" action={<CopyButton text={output} />}>
        <Segmented options={FORMATS} value={format} onChange={setFormat} label="형식" className="self-start" />
        <pre className="overflow-x-auto rounded-md border p-group font-mono text-xs">{output}</pre>
      </Section>
    </div>
  );
}
