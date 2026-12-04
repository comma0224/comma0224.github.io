"use client";

import { useState } from "react";
import { QuestionList, scale } from "@/components/kit/question-list";
import { ScoreBars, TestResult } from "@/components/kit/test-result";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { DIMS, ORDER, PROFILES, QUESTIONS } from "./data";

const options = scale(["전혀 아니다", "아니다", "보통이다", "그렇다", "매우 그렇다"], 1);
const questions = QUESTIONS.map((q) => ({ text: q.text, options }));

export function Big5Tool() {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <Section title="문항"><QuestionList questions={questions} onDone={setAnswers} /></Section>;
  const pct = ORDER.map((k) => {
    const raw = QUESTIONS.reduce((s, q, i) => (q.dim === k ? s + (q.rev ? 6 - answers[i] : answers[i]) : s), 0);
    return { k, v: Math.round(((raw - 5) / 20) * 100) };
  });
  // 가장 높은 두 차원으로 이름 — 같으면 OCEAN 차례(정렬이 안정적이라)
  const top = [...pct].sort((a, b) => b.v - a.v);
  const title = PROFILES[top[0].k + top[1].k] ?? "균형 잡힌 성격";
  return (
    <Section title="결과">
      <TestResult label="성격 프로필" title={title} onRestart={() => setAnswers(null)}>
        <ScoreBars items={pct.map(({ k, v }) => ({ label: DIMS[k].name, value: v, strong: k === top[0].k || k === top[1].k }))} />
        <InfoList items={pct.map(({ k, v }) => {
          const level = DIMS[k].levels.find((l) => v >= l.min) ?? DIMS[k].levels[DIMS[k].levels.length - 1];
          return [`${DIMS[k].name} · ${level.label}`, level.desc] as const;
        })} />
      </TestResult>
    </Section>
  );
}
