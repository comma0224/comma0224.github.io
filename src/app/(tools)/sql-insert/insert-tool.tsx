"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { Pick } from "@/components/kit/pick";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Input } from "@/components/ui/input";
import { detectFormat, FORMAT_LABELS } from "@/lib/table-data";
import { type InsertOptions, type Quote, toInsert } from "./insert";

const QUOTES: { value: Quote; label: string }[] = [
  { value: "none", label: "이름 그대로" },
  { value: "`", label: "`이름` MySQL" },
  { value: '"', label: '"이름" 표준' },
];

export function InsertTool() {
  const [input, setInput] = useState("");
  const [o, setO] = useState<InsertOptions>({ table: "users", quote: "none", multi: true, nullEmpty: true, bareNumber: true });
  const set = (patch: Partial<InsertOptions>) => setO({ ...o, ...patch });

  return (
    <TextConverter
      head={input.trim() && <span className="text-xs text-muted-foreground">{FORMAT_LABELS[detectFormat(input)]}</span>}
      input={input}
      onInput={setInput}
      result={runConvert(input, (text) => toInsert(text, o))}
      placeholder={"id,name,email\n1,홍길동,hong@example.com\n2,김철수,"}
      options={
        <>
          <Input aria-label="테이블 이름" className="h-8 w-36 font-mono" placeholder="table_name" value={o.table} onChange={(e) => set({ table: e.target.value })} />
          <Pick aria-label="컬럼 이름 감싸기" options={QUOTES} value={o.quote} onChange={(quote) => set({ quote })} className="w-36" />
          <Check checked={o.multi} onChange={(multi) => set({ multi })}>한 문장으로</Check>
          <Check checked={o.nullEmpty} onChange={(nullEmpty) => set({ nullEmpty })}>빈 값은 NULL</Check>
          <Check checked={o.bareNumber} onChange={(bareNumber) => set({ bareNumber })}>숫자는 따옴표 없이</Check>
        </>
      }
    />
  );
}
