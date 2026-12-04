"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Check } from "@/components/form";
import { detectFormat, FORMAT_LABELS } from "@/lib/table-data";
import { type Align, toMarkdown } from "./table";

const ALIGNS = [{ value: "left", label: "왼쪽" }, { value: "center", label: "가운데" }, { value: "right", label: "오른쪽" }] as const;

export function TableTool() {
  const [input, setInput] = useState("");
  const [align, setAlign] = useState<Align>("left");
  const [pad, setPad] = useState(true);
  const result = runConvert(input, (t) => toMarkdown(t, align, pad));
  return (
    <TextConverter
      input={input}
      onInput={setInput}
      result={result}
      placeholder={"이름,나이,도시\n홍길동,30,서울"}
      options={
        <>
          <Segmented label="정렬" value={align} options={ALIGNS} onChange={setAlign} />
          <Check checked={pad} onChange={setPad}>칸 너비 맞추기</Check>
          {input.trim() && <span className="text-xs text-muted-foreground">{FORMAT_LABELS[detectFormat(input)]}</span>}
        </>
      }
    />
  );
}
