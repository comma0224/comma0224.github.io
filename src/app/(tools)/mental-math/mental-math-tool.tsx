"use client";

import { InfoList } from "@/components/kit/info-list";
import { isObject, localValue } from "@/lib/local-value";
import { useEffect, useRef, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { randomIndex } from "@/lib/random";
import { cn } from "@/lib/utils";


type Level = "easy" | "normal" | "hard";
type Phase = "idle" | "playing" | "done";

const LEVELS: { key: Level; label: string; desc: string }[] = [
  { key: "easy", label: "쉬움", desc: "한 자리 더하기·빼기" },
  { key: "normal", label: "보통", desc: "두 자리 더하기·빼기, 구구단" },
  { key: "hard", label: "어려움", desc: "세 자리 더하기·빼기, 곱하기·나누기" },
];

const SECONDS = 60;
const bestStore = localValue<Best>("mental-math:best", {}, (v) => (isObject(v) ? (Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Record<string, number>) : undefined));

interface Question {
  text: string;
  answer: number;
}

const between = (min: number, max: number) => min + randomIndex(max - min + 1);

// 답은 항상 0 이상의 정수
function makeQuestion(level: Level): Question {
  const ops = level === "easy" ? ["+", "-"] : level === "normal" ? ["+", "-", "×"] : ["+", "-", "×", "÷"];
  const op = ops[randomIndex(ops.length)];
  if (op === "×") {
    const [a, b] = level === "hard" ? [between(11, 99), between(2, 9)] : [between(2, 9), between(2, 9)];
    return { text: `${a} × ${b}`, answer: a * b };
  }
  if (op === "÷") {
    const b = between(2, 12);
    const answer = between(2, 15);
    return { text: `${b * answer} ÷ ${b}`, answer };
  }
  const max = level === "easy" ? 9 : level === "normal" ? 99 : 999;
  const min = level === "easy" ? 1 : 10;
  let a = between(min, max);
  let b = between(min, max);
  if (op === "-" && b > a) [a, b] = [b, a];
  return { text: `${a} ${op} ${b}`, answer: op === "+" ? a + b : a - b };
}

type Best = Partial<Record<Level, number>>;
const FIRST: Question = { text: "1 + 1", answer: 2 };

export function MentalMathTool() {
  const [level, setLevel] = useState<Level>("normal");
  const [phase, setPhase] = useState<Phase>("idle");
  const [question, setQuestion] = useState<Question>(FIRST);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const best = bestStore.use();
  const [newBest, setNewBest] = useState(false);
  const endAt = useRef(0);

  // 최고 기록 읽기, 다른 화면에 갔다 오면 하던 판은 끝냄
  useEffect(() => {
    const id = setTimeout(() => {
      setPhase((p) => (p === "playing" ? "idle" : p));
    });
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => {
      const ms = endAt.current - performance.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) setPhase("done");
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  // 끝나면 최고 기록 갱신
  useEffect(() => {
    if (phase !== "done" || score <= (best[level] ?? 0)) return;
    const id = setTimeout(() => {
      const next = { ...best, [level]: score };
      bestStore.set(next);
      setNewBest(true);
    });
    return () => clearTimeout(id);
  }, [phase, score, level, best]);

  function start() {
    setQuestion(makeQuestion(level));
    setAnswer("");
    setScore(0);
    setSkipped(0);
    setLeft(SECONDS);
    setNewBest(false);
    endAt.current = performance.now() + SECONDS * 1000;
    setPhase("playing");
  }

  function type(value: string) {
    if (!/^\d*$/.test(value)) return;
    if (value !== "" && Number(value) === question.answer) {
      setScore(score + 1);
      setQuestion(makeQuestion(level));
      setAnswer("");
      return;
    }
    setAnswer(value);
  }

  function skip() {
    setSkipped(skipped + 1);
    setQuestion(makeQuestion(level));
    setAnswer("");
  }

  return (
      <Section title="게임" action={phase === "playing" && <Button size="sm" variant="outline" onClick={start}>다시 하기</Button>}>
        <div className="mx-auto flex w-full max-w-[360px] flex-col gap-group">
          <div className="flex flex-wrap items-center gap-inline">
            {LEVELS.map((l) => (
              <Button key={l.key} size="sm" variant="outline" aria-pressed={level === l.key} disabled={phase === "playing"} onClick={() => setLevel(l.key)}>
                {l.label}
              </Button>
            ))}
            <span className="text-xs text-muted-foreground">{LEVELS.find((l) => l.key === level)!.desc}</span>
          </div>

          <div className="flex items-baseline justify-between text-sm">
            <span>
              맞힘 <span className="font-mono text-lg font-semibold tabular-nums">{score}</span>
            </span>
            <span className={cn("font-mono text-lg font-semibold tabular-nums", phase === "playing" && left <= 10 ? "text-danger" : "text-foreground")}>{left}초</span>
          </div>

          {phase === "playing" ? (
            <>
              <div className="rounded-md border bg-muted py-section text-center font-mono text-3xl font-semibold tabular-nums">{question.text} = ?</div>
              <div className="flex gap-inline">
                <Input
                  autoFocus
                 
                  aria-label="답"
                  inputMode="numeric"
                  autoComplete="off"
                  className="flex-1 text-center font-mono text-lg"
                  value={answer}
                  onChange={(e) => type(e.target.value)}
                />
                <Button size="sm" variant="ghost" onPointerDown={(e) => e.preventDefault()} onClick={skip}>건너뛰기</Button>
              </div>
            </>
          ) : phase === "done" ? (
            <>
              <InfoList
                items={[
                  ["맞힌 문제", `${score}개${newBest ? " (최고 기록)" : ""}`],
                  ["건너뛴 문제", `${skipped}개`],
                  [`최고 기록 (${LEVELS.find((l) => l.key === level)!.label})`, `${best[level] ?? 0}개`],
                ]}
              />
              <Button size="sm" onClick={start}>다시 하기</Button>
            </>
          ) : (
            <>
              <Button size="sm" onClick={start}>시작</Button>
              {best[level] !== undefined && <p className="text-center text-xs text-muted-foreground">최고 기록 {best[level]}개</p>}
            </>
          )}
        </div>
      </Section>
    
  );
}
