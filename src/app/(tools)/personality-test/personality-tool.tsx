"use client";

import { useState } from "react";
import { QuestionList } from "@/components/kit/question-list";
import { ScoreBars, TestResult } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { AXES, QUESTIONS, SCALE, SCALE_MAX, TYPES } from "./questions";

const questions = QUESTIONS.map((q) => ({ text: q.text, options: SCALE }));

/** 축마다 (합 / 최대) → 앞 글자 비율 0~1 — 문항·점수가 모두 홀수라 0.5 는 나오지 않는다 */
function score(answers: number[]) {
  return AXES.map((a) => {
    const items = QUESTIONS.map((q, i) => ({ q, v: answers[i] })).filter(({ q }) => q.axis === a.axis);
    const sum = items.reduce((s, { q, v }) => s + (q.reverse ? -v : v), 0);
    const ratio = (sum / (items.length * SCALE_MAX) + 1) / 2;
    return { ...a, ratio, letter: ratio > 0.5 ? a.first : a.second };
  });
}

export function PersonalityTool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const axes = score(answers);
  const type = axes.map((a) => a.letter).join("");
  return (
    <Section title="결과">
      <TestResult label="나의 유형" title={`${type} · ${TYPES[type].name}`} desc={TYPES[type].desc} onRestart={() => setAnswers(null)}>
        <ScoreBars items={axes.flatMap((a) => {
          const first = Math.round(a.ratio * 100);
          return [
            { label: `${a.first} ${a.firstName}`, value: first, strong: a.letter === a.first },
            { label: `${a.second} ${a.secondName}`, value: 100 - first, strong: a.letter === a.second },
          ];
        })} />
      </TestResult>
    </Section>
  );
}
