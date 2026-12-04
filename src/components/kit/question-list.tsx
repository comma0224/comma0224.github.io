"use client";

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { ProgressBar } from "@/components/progress";
import { Button } from "@/components/ui/button";

export interface Question {
  text: string;
  /** 고르는 답 — value 는 채점 값 */
  options: readonly { label: string; value: number }[];
}

/** 검사 문항을 하나씩 — 답을 고르면 다음 문항, 마지막 답을 고르면 onDone(문항 차례대로의 값). 앞으로 돌아가 바꿀 수 있다 */
export function QuestionList({ questions, onDone }: { questions: readonly Question[]; onDone: (answers: number[]) => void }) {
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [index, setIndex] = useState(0);
  const q = questions[index];

  function pick(value: number) {
    const next = [...answers];
    next[index] = value;
    setAnswers(next);
    if (index < questions.length - 1) setIndex(index + 1);
    else onDone(questions.map((_, i) => next[i] ?? 0));
  }

  return (
    <div className="flex flex-col gap-group">
      <div className="flex items-center gap-inline text-xs text-muted-foreground tabular-nums">
        <Button variant="ghost" size="icon-sm" aria-label="이전 문항" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ChevronLeft />
        </Button>
        <ProgressBar value={index / questions.length} label="답한 문항" className="flex-1" />
        <span>{index + 1} / {questions.length}</span>
      </div>
      <p className="min-h-12 text-base font-medium">{q.text}</p>
      <div className="flex flex-col gap-inline">
        {q.options.map((o) => (
          <Button
            key={o.label}
            variant="outline"
            aria-pressed={answers[index] === o.value}
            className="h-auto min-h-9 justify-start py-2 text-left whitespace-normal aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
            onClick={() => pick(o.value)}
          >
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** 같은 간격의 답(동의 정도) — labels 차례대로 0, 1, 2… */
export const scale = (labels: readonly string[], start = 0) => labels.map((label, i) => ({ label, value: start + i }));
