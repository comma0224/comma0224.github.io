"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { LOAD_FAILED, useLazy } from "@/lib/use-lazy";

export function ComposeTool() {
  const [input, setInput] = useState("");
  const [wide, setWide] = useState(false);
  // composerize 는 처음 붙여 넣을 때 불러온다
  const { lib, error } = useLazy(() => import("composerize"), !!input.trim());

  const result = error
    ? { output: "", error: LOAD_FAILED }
    : !lib
      ? { output: "" }
      : runConvert(input.trim(), (text) => {
          try {
            return lib.default(text, null, "latest", wide ? 4 : 2);
          } catch {
            throw new Error("docker run 명령을 읽지 못했어요..");
          }
        });

  return (
    <TextConverter
      input={input}
      onInput={setInput}
      result={result}
      placeholder="docker run -d --name web -p 80:80 -v ./html:/usr/share/nginx/html --restart unless-stopped nginx:1.30"
      options={<Check checked={wide} onChange={setWide}>들여쓰기 4칸</Check>}
    />
  );
}
