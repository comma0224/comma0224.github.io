"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { engToKor, korToEng } from "./keymap";

const MODES = [{ value: "toKor", label: "영 → 한" }, { value: "toEng", label: "한 → 영" }] as const;
type Mode = (typeof MODES)[number]["value"];

export function KeyboardTool() {
  const [mode, setMode] = useState<Mode>("toKor");
  const [input, setInput] = useState("");
  const result = runConvert(input, mode === "toKor" ? engToKor : korToEng);
  return (
    <TextConverter
      head={<Segmented label="방향" value={mode} options={MODES} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={mode === "toKor" ? "dkssudgktpdy" : "ㅗ디ㅣㅐ"}
      onSwap={() => { setInput(result.output); setMode(mode === "toKor" ? "toEng" : "toKor"); }}
    />
  );
}
