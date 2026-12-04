"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { Textarea } from "@/components/ui/textarea";
import { dec, num } from "@/lib/format";
import { readNumbers, stats } from "./stats";

export function AverageTool() {
  const [input, setInput] = useState("");
  const { numbers, wrong } = readNumbers(input);
  const s = numbers.length ? stats(numbers) : null;

  return (
    <Columns>
      <Section title="숫자">
        <Textarea aria-label="숫자 목록" rows={10} spellCheck={false} className="font-mono" placeholder={"85 92 78 90 88"} value={input} onChange={(e) => setInput(e.target.value)} />
        {wrong.length > 0 && <p className="text-sm text-warning">숫자가 아니라 뺐어요: {wrong.slice(0, 5).join(", ")}{wrong.length > 5 ? ` 외 ${wrong.length - 5}개` : ""}</p>}
      </Section>
      <Section title="결과">
        {s && (
          <>
            <Headline label="평균" value={dec(s.mean)} sub={`${num(s.n)}개 · 합 ${dec(s.sum)}`} />
            <InfoList
              items={[
                ["중앙값", dec(s.median)],
                ["최빈값", s.modes.length ? s.modes.slice(0, 5).map((m) => dec(m)).join(", ") + (s.modes.length > 5 ? " …" : "") : "없음"],
                ["최솟값", dec(s.min)],
                ["최댓값", dec(s.max)],
                ["범위", dec(s.max - s.min)],
                ["분산 (모집단)", dec(s.variance)],
                ["표준편차 (모집단)", dec(s.sd)],
                ["표준편차 (표본)", s.sampleSd === null ? "-" : dec(s.sampleSd)],
              ]}
            />
          </>
        )}
      </Section>
    </Columns>
  );
}
