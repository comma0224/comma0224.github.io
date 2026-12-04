"use client";

import { useDeferredValue, useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Input } from "@/components/ui/input";
import { generate, type Lang } from "./infer";

const LANGS = [{ value: "ts", label: "TypeScript" }, { value: "java", label: "Java record" }] as const;
const SAMPLE = `{
  "id": 1,
  "user_name": "comma",
  "tags": ["dev", "tool"],
  "orders": [
    { "id": 10, "price": 12000 },
    { "id": 11, "price": 8500, "memo": "문 앞" }
  ]
}`;

export function TypeTool() {
  const [lang, setLang] = useState<Lang>("ts");
  const [input, setInput] = useState("");
  const [rootName, setRootName] = useState("Root");
  const text = useDeferredValue(input);

  return (
    <TextConverter
      head={<Segmented label="언어" options={LANGS} value={lang} onChange={setLang} />}
      input={input}
      onInput={setInput}
      result={runConvert(text.trim(), (t) => generate(t, rootName, lang))}
      placeholder={SAMPLE}
      options={<Input aria-label="맨 위 타입 이름" className="h-8 w-40 font-mono" value={rootName} onChange={(e) => setRootName(e.target.value)} />}
    />
  );
}
