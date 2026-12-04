"use client";

import { useEffect, useState } from "react";
import { WORDS } from "./words";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Pick } from "@/components/kit/pick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toChosung } from "@/lib/hangul";
import { shuffle } from "@/lib/random";


const ROUND = 10;
const ALL = "전체";
const CATEGORIES = [ALL, ...Object.keys(WORDS)];

interface Item {
  word: string;
  hint: string;
  category: string;
}

interface Round {
  items: Item[];
  index: number;
  correct: number;
  hinted: boolean; // 지금 문제에서 힌트를 봤는지
  revealed: boolean; // 맞혔거나 포기해서 정답을 보여 주는 중
  solved: boolean;
}

function newRound(category: string): Round {
  const pool = Object.entries(WORDS)
    .filter(([c]) => category === ALL || c === category)
    .flatMap(([c, list]) => list.map(([word, hint]) => ({ word, hint, category: c })));
  return { items: shuffle(pool).slice(0, ROUND), index: 0, correct: 0, hinted: false, revealed: false, solved: false };
}

export function ChosungQuizTool() {
  const [category, setCategory] = useState(ALL);
  const [round, setRound] = useState<Round | null>(null);
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setRound((r) => r ?? newRound(ALL)));
    return () => clearTimeout(id);
  }, []);

  const item = round?.items[round.index];
  const finished = !!round && round.index >= round.items.length;

  function submit() {
    if (!round || !item || round.revealed) return;
    // 같은 분류에 초성이 같은 낱말이 또 있으면(ㄱㄹ 기린·고래, ㅇㄱ 야구·양궁) 그것도 정답
    const typed = answer.replace(/\s/g, "");
    const accepted = WORDS[item.category].map(([w]) => w.replace(/\s/g, "")).filter((w) => toChosung(w) === toChosung(item.word.replace(/\s/g, "")));
    if (accepted.includes(typed)) {
      setRound({ ...round, correct: round.correct + 1, revealed: true, solved: true });
      setWrong(false);
    } else setWrong(true);
  }

  function next() {
    if (!round) return;
    setRound({ ...round, index: round.index + 1, hinted: false, revealed: false, solved: false });
    setAnswer("");
    setWrong(false);
  }

  function restart(c = category) {
    setRound(newRound(c));
    setAnswer("");
    setWrong(false);
  }

  return (
      <Section title="퀴즈" action={
          <div className="flex items-center gap-inline">
            <Pick aria-label="분류" options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={(v) => { setCategory(v); restart(v); }} className="w-28" />
            <Button size="sm" variant="ghost" onClick={() => restart()}>새로 하기</Button>
          </div>
        }
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-group">
          {round && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{Math.min(round.index + 1, round.items.length)} / {round.items.length}</span>
              <span>맞힌 문제 <span className="font-mono font-semibold tabular-nums">{round.correct}</span></span>
            </div>
          )}
          {finished ? (
            <div className="flex flex-col items-center gap-group rounded-md border py-section">
              <p className="text-lg font-semibold">{round!.items.length}문제 중 {round!.correct}문제를 맞혔어요.</p>
              <Button size="sm" onClick={() => restart()}>한 판 더</Button>
            </div>
          ) : item ? (
            <>
              <div className="flex flex-col items-center gap-inline rounded-md border py-section">
                <Badge variant="outline">{item.category}</Badge>
                <p className="font-mono text-4xl font-bold tracking-[0.2em]">{round!.revealed ? item.word : toChosung(item.word)}</p>
                {(round!.hinted || round!.revealed) && <p className="text-sm text-muted-foreground">{item.hint}</p>}
              </div>
              {round!.revealed ? (
                <div className="flex flex-col gap-inline">
                  <Notice variant={round!.solved ? "info" : "warning"}>{!round!.solved ? `정답은 "${item.word}" 였어요.` : answer.replace(/\s/g, "") === item.word.replace(/\s/g, "") ? "정답이에요!" : `정답이에요! 준비한 낱말은 "${item.word}" 였어요.`}</Notice>
                  <Button size="sm" className="self-center" autoFocus onClick={next}>{round!.index + 1 >= round!.items.length ? "결과 보기" : "다음 문제"}</Button>
                </div>
              ) : (
                <form
                  className="flex flex-col gap-inline"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  <div className="flex gap-inline">
                    <Input required aria-label="정답" autoComplete="off" className="min-w-0 flex-1" value={answer} onChange={(e) => (setAnswer(e.target.value), setWrong(false))} />
                    <Button size="sm" type="submit">확인</Button>
                  </div>
                  <div className="flex gap-inline">
                    <Button size="sm" variant="outline" disabled={round!.hinted} onClick={() => setRound({ ...round!, hinted: true })}>힌트</Button>
                    <Button size="sm" variant="ghost" onClick={() => setRound({ ...round!, revealed: true })}>정답 보기</Button>
                  </div>
                  {wrong && <p className="text-sm text-danger">아니에요.. 다시 생각해 보세요.</p>}
                </form>
              )}
            </>
          ) : null}
        </div>
      </Section>
    
  );
}
