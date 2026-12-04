"use client";

import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { TextConverter } from "@/components/kit/text-converter";
import { bytes } from "@/lib/format";

interface Options { mangle: boolean; dropConsole: boolean; keepLicense: boolean }

async function minify(code: string, o: Options) {
  const { minify } = await import("terser"); // 처음 줄일 때 불러온다
  const out = await minify(code, {
    ecma: 2020,
    module: /\b(import|export)\b/.test(code),
    mangle: o.mangle,
    compress: { drop_console: o.dropConsole, passes: 2 },
    format: { comments: o.keepLicense ? "some" : false },
  });
  return out.code ?? "";
}

export function JsTool() {
  const [input, setInput] = useState("");
  const [o, setO] = useState<Options>({ mangle: true, dropConsole: false, keepLicense: true });
  const [result, setResult] = useState<{ key: string; output: string; error?: string } | null>(null);
  const key = `${JSON.stringify(o)}\n${input}`;

  // 적기를 멈추면 줄인다(terser 는 비동기)
  useEffect(() => {
    if (!input.trim()) return;
    const k = `${JSON.stringify(o)}\n${input}`;
    const timer = setTimeout(() => {
      minify(input, o).then(
        (output) => setResult({ key: k, output }),
        (e: { message?: string; line?: number; col?: number }) =>
          setResult({ key: k, output: "", error: `${e.line ? `${e.line}줄 ${(e.col ?? 0) + 1}칸: ` : ""}${e.message ?? "줄이지 못했어요.."}` }),
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [input, o]);

  const current = input.trim() && result?.key === key ? result : null;
  const before = new TextEncoder().encode(input).length;
  const after = current?.output ? new TextEncoder().encode(current.output).length : 0;

  return (
    <TextConverter
      input={input}
      onInput={setInput}
      result={{ output: current?.output ?? "", error: current?.error }}
      placeholder={"function greet(name) {\n  const message = '안녕하세요, ' + name;\n  console.log(message);\n  return message;\n}"}
      options={
        <>
          <Check checked={o.mangle} onChange={(mangle) => setO({ ...o, mangle })}>변수 이름 줄이기</Check>
          <Check checked={o.dropConsole} onChange={(dropConsole) => setO({ ...o, dropConsole })}>console 지우기</Check>
          <Check checked={o.keepLicense} onChange={(keepLicense) => setO({ ...o, keepLicense })}>라이선스 주석 남기기</Check>
          {after > 0 && <span className="text-xs text-muted-foreground tabular-nums">{bytes(before)} → {bytes(after)} ({Math.round((1 - after / before) * 100)}%↓)</span>}
        </>
      }
    />
  );
}
