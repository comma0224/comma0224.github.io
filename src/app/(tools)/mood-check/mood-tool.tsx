"use client";

import { useState } from "react";
import { QuestionList, scale } from "@/components/kit/question-list";
import { Segmented } from "@/components/kit/segmented";
import { TestResult } from "@/components/kit/test-result";
import { Section } from "@/components/section";
import { OPTIONS, TESTS, type Test } from "./tests";

const options = scale(OPTIONS);
const PICKS = TESTS.map((t) => ({ value: t.id, label: t.name }));

function Run({ test }: { test: Test }) {
  const [answers, setAnswers] = useState<number[] | null>(null);
  if (!answers) return <QuestionList questions={test.items.map((text) => ({ text, options }))} onDone={setAnswers} />;
  const total = answers.reduce((s, v) => s + v, 0);
  const level = test.levels.find((l) => total <= l.max) ?? test.levels[test.levels.length - 1];
  // PHQ-9 마지막 문항(스스로를 해치는 생각)에 하나라도 답하면 점수와 상관없이 도움받을 곳을 먼저 보인다
  const risk = test.id === "phq9" && answers[8] > 0;
  return (
    <TestResult label={`${test.short} 점수`} title={`${total}점 · ${level.label}`} desc={level.desc} onRestart={() => setAnswers(null)}>
      {risk && (
        <p role="alert" className="rounded-md border border-danger-border bg-danger-soft p-group text-sm leading-relaxed text-danger">
          스스로를 해치고 싶은 생각이 든다면 혼자 견디지 말고 지금 바로 이야기해 주세요. 자살예방상담 109(24시간, 문자·카카오톡도 돼요) · 정신건강위기상담 1577-0199 · 위급하면 119
        </p>
      )}
      <p className="text-xs text-muted-foreground">진단이 아닌 참고용이에요</p>
    </TestResult>
  );
}

export function MoodTool() {
  const [id, setId] = useState<Test["id"]>("phq9");
  const test = TESTS.find((t) => t.id === id) ?? TESTS[0];
  return (
    <Section title="지난 2주 동안" action={<Segmented label="검사" value={id} options={PICKS} onChange={setId} />}>
      <Run key={id} test={test} />
    </Section>
  );
}
