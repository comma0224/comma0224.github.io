"use client";

import { useState } from "react";
import { QuestionList } from "@/components/kit/question-list";
import { ScoreBars, TestResult, TipBox } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { COMBOS, ORDER, QUESTIONS, RESULTS } from "./data";

// 답 값 = 그 유형의 ORDER 자리
const questions = QUESTIONS.map((q) => ({ text: q.text, options: q.options.map((o) => ({ label: o.text, value: ORDER.indexOf(o.dim) })) }));

export function DiscTool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const ranked = ORDER.map((k, i) => ({ k, n: answers.filter((a) => a === i).length })).sort((a, b) => b.n - a.n);
  const [first, second] = ranked;
  const r = RESULTS[first.k];
  // 1·2위가 2개 안으로 붙으면 섞인 유형
  const combo = first.n - second.n <= 2 ? COMBOS[[first.k, second.k].sort().join("")] : undefined;
  return (
    <Section title="결과">
      <TestResult label={`${first.k} 유형`} title={r.name} sub={combo ?? r.sub} desc={r.desc} traits={r.traits} onRestart={() => setAnswers(null)}>
        <ScoreBars items={ORDER.map((k) => ({ label: `${k} ${RESULTS[k].name}`, value: Math.round((answers.filter((a) => a === ORDER.indexOf(k)).length / answers.length) * 100), strong: k === first.k }))} />
        <TipBox>{r.tip}</TipBox>
      </TestResult>
    </Section>
  );
}
