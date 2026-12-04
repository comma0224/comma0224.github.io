"use client";

import { useState } from "react";
import { QuestionList } from "@/components/kit/question-list";
import { TestResult, TipBox } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { QUESTIONS, RESULTS } from "./data";

const questions = QUESTIONS.map((q) => ({ text: q.text, options: q.options.map((o) => ({ label: o.text, value: o.score })) }));

export function MentalAgeTool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const total = answers.reduce((s, v) => s + v, 0);
  const r = RESULTS.find((x) => total <= x.max) ?? RESULTS[RESULTS.length - 1];
  return (
    <Section title="결과">
      <TestResult label="정신연령" title={r.age} sub={r.title} desc={r.desc} traits={r.traits} onRestart={() => setAnswers(null)}>
        <TipBox>{r.tip}</TipBox>
      </TestResult>
    </Section>
  );
}
