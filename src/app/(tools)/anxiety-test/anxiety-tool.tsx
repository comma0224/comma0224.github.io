"use client";

import { useState } from "react";
import { QuestionList, scale } from "@/components/kit/question-list";
import { ScoreBars, TestResult, TipBox } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { KINDS, QUESTIONS, type Kind } from "./data";

const ORDER = Object.keys(KINDS) as Kind[];
const options = scale(["전혀 아니다", "거의 아니다", "가끔 그렇다", "자주 그렇다", "항상 그렇다"]);
// 같은 유형이 이어지지 않게 유형을 번갈아 묻는다(유형마다 4문항)
const ASKED = QUESTIONS.map((q, i) => ({ q, at: (i % 4) * ORDER.length + ORDER.indexOf(q.type) })).sort((a, b) => a.at - b.at).map(({ q }) => q);
const questions = ASKED.map((q) => ({ text: q.text, options }));

export function AnxietyTool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const pct = ORDER.map((k) => {
    const vals = ASKED.flatMap((q, i) => (q.type === k ? [answers[i]] : []));
    return { k, v: Math.round((vals.reduce((s, v) => s + v, 0) / (vals.length * 4)) * 100) };
  }).sort((a, b) => b.v - a.v);
  const [first, second] = pct;
  const main = KINDS[first.k];
  // 둘째가 가깝고(20 안) 어느 정도 높으면(20 이상) 함께 보인다
  const both = first.v - second.v <= 20 && second.v >= 20;
  return (
    <Section title="결과">
      <TestResult label="가장 두드러진 불안" title={main.name} sub={both ? `${KINDS[second.k].name}도 비슷해요` : undefined} desc={main.summary} onRestart={() => setAnswers(null)}>
        <ScoreBars items={pct.map(({ k, v }) => ({ label: KINDS[k].name, value: v, strong: k === first.k }))} />
        {main.tips.map((t) => <TipBox key={t.title}><b className="font-medium">{t.title}</b> — {t.desc}</TipBox>)}
        <p className="text-xs text-muted-foreground">진단이 아닌 참고용이에요</p>
      </TestResult>
    </Section>
  );
}
