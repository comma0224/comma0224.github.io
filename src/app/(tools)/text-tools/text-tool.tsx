"use client";

import { useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Check } from "@/components/form";
import { num } from "@/lib/format";
import { type CaseKey, convertCase, escapeHtml, type LineOptions, type Sort, tidyLines, unescapeHtml } from "./text";

const MODES = [{ value: "case", label: "대소문자" }, { value: "lines", label: "줄 정리" }, { value: "html", label: "HTML" }] as const;
type Mode = (typeof MODES)[number]["value"];
const CASES: { value: CaseKey; label: string }[] = [
  { value: "upper", label: "UPPER" }, { value: "lower", label: "lower" }, { value: "title", label: "Title Case" },
  { value: "sentence", label: "Sentence case" }, { value: "camel", label: "camelCase" }, { value: "pascal", label: "PascalCase" },
  { value: "snake", label: "snake_case" }, { value: "kebab", label: "kebab-case" }, { value: "constant", label: "CONSTANT_CASE" },
];
const SORTS: { value: Sort; label: string }[] = [
  { value: "none", label: "그대로" }, { value: "asc", label: "오름차순" }, { value: "desc", label: "내림차순" }, { value: "reverse", label: "순서 뒤집기" },
];
const HTML = [{ value: "escape", label: "이스케이프" }, { value: "unescape", label: "되돌리기" }] as const;
type Html = (typeof HTML)[number]["value"];

export function TextTool() {
  const [mode, setMode] = useState<Mode>("case");
  const [input, setInput] = useState("");
  const [caseKey, setCaseKey] = useState<CaseKey>("upper");
  const [lo, setLo] = useState<LineOptions>({ trim: true, removeEmpty: true, unique: true, sort: "none" });
  const [html, setHtml] = useState<Html>("escape");

  const lines = mode === "lines" && input ? tidyLines(input, lo) : [];
  const result = runConvert(input, (t) => (mode === "case" ? convertCase(t, caseKey) : mode === "lines" ? lines.join("\n") : html === "escape" ? escapeHtml(t) : unescapeHtml(t)));
  const options = mode === "case" ? (
    <Pick aria-label="표기" value={caseKey} options={CASES} onChange={setCaseKey} className="w-48" />
  ) : mode === "lines" ? (
    <>
      <Check checked={lo.trim} onChange={(trim) => setLo({ ...lo, trim })}>앞뒤 공백 지우기</Check>
      <Check checked={lo.removeEmpty} onChange={(removeEmpty) => setLo({ ...lo, removeEmpty })}>빈 줄 지우기</Check>
      <Check checked={lo.unique} onChange={(unique) => setLo({ ...lo, unique })}>중복 지우기</Check>
      <Pick aria-label="정렬" value={lo.sort} options={SORTS} onChange={(sort) => setLo({ ...lo, sort })} className="w-36" />
      {input && <span className="text-xs text-muted-foreground tabular-nums">{num(input.split(/\r?\n/).length)}줄 → {num(lines.length)}줄</span>}
    </>
  ) : (
    <Segmented label="방향" value={html} options={HTML} onChange={setHtml} />
  );

  return (
    <TextConverter
      head={<Segmented label="방식" value={mode} options={MODES} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      options={options}
      placeholder={mode === "html" ? "<p>HTML</p>" : undefined}
      onSwap={mode === "html" ? () => { setInput(result.output); setHtml(html === "escape" ? "unescape" : "escape"); } : undefined}
    />
  );
}
