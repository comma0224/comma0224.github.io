"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { CONVERT } from "./escape";

// '\uXXXX' 는 한글 글꼴에서 ₩uXXXX 로 보여 이름을 '유니코드'로
const KINDS = [{ value: "string", label: "문자열" }, { value: "unicode", label: "유니코드" }, { value: "sql", label: "SQL" }, { value: "regex", label: "정규식" }] as const;
type Kind = (typeof KINDS)[number]["value"];
const DIRS = [{ value: "to", label: "이스케이프" }, { value: "back", label: "되돌리기" }] as const;

export function EscapeTool() {
  const [kind, setKind] = useState<Kind>("string");
  const [back, setBack] = useState(false);
  const [input, setInput] = useState("");
  const result = runConvert(input, CONVERT[kind][back ? 1 : 0]);
  return (
    <TextConverter
      head={<Segmented label="종류" value={kind} options={KINDS} onChange={setKind} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={back ? '첫 줄\\n\\"둘째\\" 줄' : '첫 줄\n"둘째" 줄'}
      onSwap={() => { setInput(result.output); setBack(!back); }}
      options={<Segmented label="방향" value={back ? "back" : "to"} options={DIRS} onChange={(v) => setBack(v === "back")} />}
    />
  );
}
