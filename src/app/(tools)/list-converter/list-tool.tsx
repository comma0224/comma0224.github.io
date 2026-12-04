"use client";

import { useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Check } from "@/components/form";
import { Button } from "@/components/ui/button";
import { type Clean, type Format, join, PRESETS, QUOTES, SEPS, split, tidy, WRAPS } from "./list";

const MODES = [{ value: "join", label: "줄 → 한 줄" }, { value: "split", label: "한 줄 → 줄" }] as const;
type Mode = (typeof MODES)[number]["value"];
// Pick 은 빈 값을 못 받아 자리 번호로 고른다
const opts = (list: readonly { label: string }[]) => list.map((x, i) => ({ value: String(i), label: x.label }));

export function ListTool() {
  const [mode, setMode] = useState<Mode>("join");
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<Format>(PRESETS[0].format);
  const [clean, setClean] = useState<Clean>({ trim: true, noEmpty: true, unique: false });
  const result = runConvert(input, (t) => (mode === "join" ? join(t, format, clean) : split(t, clean)));
  const count = input ? tidy(mode === "join" ? input.split(/\r?\n/) : result.output.split("\n"), clean).length : 0;
  const at = <T,>(list: readonly { value: T }[], v: T) => String(list.findIndex((x) => x.value === v));

  return (
    <TextConverter
      head={<Segmented label="방향" value={mode} options={MODES} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={mode === "join" ? "apple\nbanana\ncherry" : "'apple', 'banana', 'cherry'"}
      onSwap={() => { setInput(result.output); setMode(mode === "join" ? "split" : "join"); }}
      options={
        <>
          {mode === "join" && (
            <>
              <div className="flex w-full flex-wrap gap-tight">
                {PRESETS.map((p) => (
                  <Button key={p.label} size="sm" variant="outline" className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
                    aria-pressed={p.format.quote === format.quote && p.format.sep === format.sep && p.format.wrap === format.wrap} onClick={() => setFormat(p.format)}>
                    {p.label}
                  </Button>
                ))}
              </div>
              <div className="flex w-full flex-wrap gap-inline">
                <Pick aria-label="따옴표" value={at(QUOTES, format.quote)} options={opts(QUOTES)} onChange={(i) => setFormat({ ...format, quote: QUOTES[+i].value })} className="w-40" />
                <Pick aria-label="구분자" value={at(SEPS, format.sep)} options={opts(SEPS)} onChange={(i) => setFormat({ ...format, sep: SEPS[+i].value })} className="w-40" />
                <Pick aria-label="감싸기" value={at(WRAPS, format.wrap)} options={opts(WRAPS)} onChange={(i) => setFormat({ ...format, wrap: WRAPS[+i].value })} className="w-36" />
              </div>
            </>
          )}
          <Check checked={clean.trim} onChange={(trim) => setClean({ ...clean, trim })}>공백 다듬기</Check>
          <Check checked={clean.noEmpty} onChange={(noEmpty) => setClean({ ...clean, noEmpty })}>빈 줄 빼기</Check>
          <Check checked={clean.unique} onChange={(unique) => setClean({ ...clean, unique })}>중복 빼기</Check>
          {count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{count}개</span>}
        </>
      }
    />
  );
}
