"use client";

import { useState } from "react";
import { Pick } from "@/components/kit/pick";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { LOAD_FAILED, useLazy } from "@/lib/use-lazy";

// 결과 언어 — curlconverter 의 변환 함수 이름
const TARGETS = [
  { value: "toJavaScript", label: "JavaScript fetch" },
  { value: "toNodeAxios", label: "JavaScript axios" },
  { value: "toPython", label: "Python requests" },
  { value: "toJava", label: "Java HttpClient" },
  { value: "toKotlin", label: "Kotlin OkHttp" },
  { value: "toGo", label: "Go" },
  { value: "toPhp", label: "PHP curl" },
  { value: "toCSharp", label: "C#" },
  { value: "toHTTP", label: "HTTP 요청" },
  { value: "toJsonString", label: "JSON" },
] as const;
type Target = (typeof TARGETS)[number]["value"];

const PLACEHOLDER = `curl -X POST 'https://api.example.com/users' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"comma"}'`;

export function CurlTool() {
  const [input, setInput] = useState("");
  const [target, setTarget] = useState<Target>("toJavaScript");
  // curlconverter(+ tree-sitter wasm 약 1.5MB)는 처음 붙여 넣을 때 불러온다
  const { lib, error } = useLazy(() => import("curlconverter"), !!input.trim());

  const result = error
    ? { output: "", error: LOAD_FAILED }
    : !lib
      ? { output: "" }
      : runConvert(input.trim(), (text) => {
          try {
            return lib[target](text);
          } catch {
            throw new Error("curl 명령을 읽지 못했어요.. 따옴표 짝을 확인해 주세요");
          }
        });

  return (
    <TextConverter
      input={input}
      onInput={setInput}
      result={result}
      placeholder={PLACEHOLDER}
      options={<Pick aria-label="언어" options={TARGETS} value={target} onChange={setTarget} className="w-44" />}
    />
  );
}
