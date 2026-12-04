"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Check } from "@/components/form";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { randomIndex } from "@/lib/random";
import { generate, type Lang } from "./lorem";

const LANGS = [{ value: "ko", label: "한글" }, { value: "en", label: "영문" }] as const;

export function LoremTool() {
  const [lang, setLang] = useState<Lang>("ko");
  const [count, setCount] = useState(3);
  const [seed, setSeed] = useState(1);
  const [html, setHtml] = useState(false);
  const [startLorem, setStartLorem] = useState(true);
  const paragraphs = generate(lang, count, seed, startLorem);
  const output = html ? paragraphs.map((p) => `<p>${p}</p>`).join("\n") : paragraphs.join("\n\n");
  return (
    <Columns>
      <Section title="설정" action={<Segmented label="언어" value={lang} options={LANGS} onChange={setLang} />}>
        <Labeled label="문단 수"><IntInput value={count} onChange={setCount} min={1} max={50} /></Labeled>
        <Check checked={html} onChange={setHtml}>&lt;p&gt; 태그로 감싸기</Check>
        {lang === "en" && <Check checked={startLorem} onChange={setStartLorem}>Lorem ipsum 으로 시작</Check>}
      </Section>
      <Section title={`결과 ${num(output.length)}자`} action={<div className="flex gap-tight"><Button size="sm" variant="ghost" onClick={() => setSeed(randomIndex(0x7fffffff) + 1)}><RefreshCw />다시 만들기</Button><CopyButton text={output} /></div>}>
        <Textarea aria-label="결과" rows={14} readOnly value={output} />
      </Section>
    </Columns>
  );
}
