"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Check } from "@/components/form";
import { Pick } from "@/components/kit/pick";
import { TextConverter, type ConvertResult } from "@/components/kit/text-converter";
import { Button } from "@/components/ui/button";
import { parse, sortKeys, stringify, type Indent } from "./json";
import { JsonTree } from "./json-tree";

const INDENTS = [
  { value: "2", label: "2칸" },
  { value: "4", label: "4칸" },
  { value: "tab", label: "탭" },
  { value: "min", label: "한 줄(압축)" },
] as const;

const SAMPLE = '{"name":"COMMA","tools":["json-formatter","text-diff"],"public":true,"owner":{"id":1,"tags":[]}}';

export function JsonTool() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<Indent>("2");
  const [sort, setSort] = useState(false);
  const text = useDeferredValue(input); // 큰 JSON 을 붙여 넣어도 칸이 버벅이지 않게

  // 한 번만 읽어 결과 글자와 트리가 같이 쓴다
  const { result, value } = useMemo((): { result: ConvertResult; value?: unknown } => {
    if (!text.trim()) return { result: { output: "" } };
    try {
      let v = parse(text);
      if (sort) v = sortKeys(v);
      return { result: { output: stringify(v, indent) }, value: v };
    } catch (e) {
      return { result: { output: "", error: (e as Error).message } };
    }
  }, [text, indent, sort]);

  return (
    <div className="flex flex-col gap-group">
      <TextConverter
        input={input}
        onInput={setInput}
        result={result}
        options={
          <>
            <Pick aria-label="들여쓰기" options={INDENTS} value={indent} onChange={setIndent} className="w-32" />
            <Check checked={sort} onChange={setSort}>키 정렬</Check>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setInput(SAMPLE)}>예시</Button>
          </>
        }
      />
      {value !== undefined && <JsonTree value={value} />}
    </div>
  );
}
