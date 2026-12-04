"use client";

import { useState } from "react";
import { QuestionList } from "@/components/kit/question-list";
import { ScoreBars, TestResult, TipBox } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { QUESTIONS, RESULTS, type Dim } from "./data";

const questions = QUESTIONS.map((q) => ({ text: q.text, options: q.options.map((o) => ({ label: o.text, value: o.score })) }));
/** 1~4점 n 문항의 합을 0~100 으로 */
const toPct = (vals: number[]) => Math.round(((vals.reduce((s, v) => s + v, 0) - vals.length) / (vals.length * 3)) * 100);

export function SocialTool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const total = answers.reduce((s, v) => s + v, 0);
  const r = RESULTS.find((x) => total >= x.min) ?? RESULTS[RESULTS.length - 1];
  const part = (d: Dim) => toPct(answers.filter((_, i) => QUESTIONS[i].dim === d));
  return (
    <Section title="결과">
      <TestResult label={`사회성 지수 ${toPct(answers)}점`} title={r.title} sub={r.sub} desc={r.desc} traits={r.traits} onRestart={() => setAnswers(null)}>
        <ScoreBars items={[{ label: "표현력", value: part("E") }, { label: "공감력", value: part("S") }]} />
        <TipBox>{r.tip}</TipBox>
      </TestResult>
    </Section>
  );
}
