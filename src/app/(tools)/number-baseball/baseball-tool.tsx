"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isObject, localValue } from "@/lib/local-value";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";

type Digits = 3 | 4;
interface Turn { guess: string; strike: number; ball: number }

const DIGITS = "0123456789";
const DIGIT_OPTIONS = [{ value: "3", label: "3자리" }, { value: "4", label: "4자리" }] as const;
const bestStore = localValue<Record<string, number>>("number-baseball:best", {}, (v) => (isObject(v) ? (Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Record<string, number>) : undefined));
const newAnswer = (n: Digits) => shuffle([...DIGITS]).slice(0, n).join("");

function judge(guess: string, answer: string): Turn {
  let strike = 0;
  let ball = 0;
  [...guess].forEach((d, i) => {
    if (answer[i] === d) strike++;
    else if (answer.includes(d)) ball++;
  });
  return { guess, strike, ball };
}

const label = (t: Turn, n: Digits) => (t.strike === n ? "홈런!" : t.strike || t.ball ? `${t.strike ? `${t.strike}S` : ""} ${t.ball ? `${t.ball}B` : ""}`.trim() : "아웃");

export function BaseballTool() {
  const [digits, setDigits] = useState<Digits>(3);
  const [answer, setAnswer] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [gaveUp, setGaveUp] = useState(false);
  const [crossed, setCrossed] = useState<string[]>([]);
  const best = bestStore.use();

  // 난수는 브라우저에서만 — 처음 그린 뒤 정답을 만든다
  useEffect(() => {
    const id = setTimeout(() => setAnswer((a) => a || newAnswer(3)));
    return () => clearTimeout(id);
  }, []);

  const won = turns.some((t) => t.strike === digits);
  const over = won || gaveUp;
  const error = !input ? "" : !/^\d*$/.test(input) ? "숫자만 적어 주세요.." : new Set(input).size !== input.length ? "같은 숫자는 한 번만 쓸 수 있어요.." : "";

  function start(n: Digits) {
    setDigits(n);
    setAnswer(newAnswer(n));
    setTurns([]);
    setInput("");
    setGaveUp(false);
    setCrossed([]);
  }

  function submit() {
    if (over || error || input.length !== digits) return;
    const turn = judge(input, answer);
    const next = [...turns, turn];
    setTurns(next);
    setInput("");
    if (turn.strike === digits && !(best[digits] <= next.length)) bestStore.set({ ...best, [digits]: next.length });
  }

  return (
    <Columns>
      <Section title="게임" action={<Segmented label="자릿수" options={DIGIT_OPTIONS} value={String(digits) as "3" | "4"} onChange={(v) => Number(v) !== digits && start(Number(v) as Digits)} />}>
        <form className="flex flex-wrap items-center gap-inline" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Input
            inputMode="numeric"
            aria-label="숫자"
            autoComplete="off"
            maxLength={digits}
            disabled={over}
            placeholder={digits === 3 ? "123" : "1234"}
            className="h-8 w-32 text-center font-mono text-base tracking-[0.3em]"
            value={input}
            onChange={(e) => setInput(e.target.value.trim())}
          />
          <Button type="submit" size="sm" disabled={over || !!error || input.length !== digits}>확인</Button>
          <Button type="button" size="sm" variant="ghost" disabled={over || !turns.length} onClick={() => setGaveUp(true)}>포기</Button>
          <Button type="button" size="sm" variant={over ? "default" : "ghost"} className="ml-auto" onClick={() => start(digits)}>새 게임</Button>
        </form>
        {error && <p className="text-xs text-danger">{error}</p>}
        {over && (
          <Notice variant={won ? "info" : "warning"}>
            {won ? `홈런! ${turns.length}번 만에 맞혔어요.` : "아쉬워요.."} 정답은 <strong className="font-mono">{answer}</strong>
          </Notice>
        )}
        <div className="flex flex-col gap-inline">
          <h3 className="text-sm font-medium">숫자 메모</h3>
          <div className="flex flex-wrap gap-tight">
            {[...DIGITS].map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={crossed.includes(d)}
                aria-label={`${d} 지우기`}
                onClick={() => setCrossed(crossed.includes(d) ? crossed.filter((x) => x !== d) : [...crossed, d])}
                className={cn("flex size-9 cursor-pointer items-center justify-center rounded-md border font-mono text-base transition-colors", crossed.includes(d) ? "bg-muted text-muted-foreground line-through" : "hover:bg-muted")}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">최고 기록 {digits}자리: {best[digits] === undefined ? "-" : `${best[digits]}번`}</p>
      </Section>

      <Section title="기록">
        {turns.length > 0 && (
          <SimpleTable
            head={["#", "숫자", "결과"]}
            rows={turns.map((t, i) => [
              <span key="n" className="text-muted-foreground tabular-nums">{i + 1}</span>,
              <span key="g" className="font-mono text-base tracking-[0.3em]">{t.guess}</span>,
              <span key="r" className={cn("font-semibold", t.strike === digits ? "text-primary-text" : !(t.strike || t.ball) && "text-muted-foreground")}>{label(t, digits)}</span>,
            ])}
          />
        )}
      </Section>
    </Columns>
  );
}
