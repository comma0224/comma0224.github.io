"use client";

import Link from "next/link";
import { useState } from "react";
import { StepBar } from "@/components/progress";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pad2 } from "@/lib/format";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";
import { EXAM_SIZE, PASS, progressStore, type Question, REVIEW, reviewPick, saveResult, shortOk } from "./study";
import { StudyHtml } from "./study-html";
import { answerHtml } from "./subject-home";

// 연습 문제 — 목차 문제 풀에서 20개(2목차부터 지난 목차 오답 4개 포함), 한 문제씩 풀고 끝에 한 번에 채점. 16개 맞히면 통과(이 브라우저에 기록)
// 정답이 문제 파일에 함께 있어 '시험'이 아니라 연습 — 보기 섞기는 외우기만 막는다

interface Item { q: Question; n: number; order: number[] }
type Answer = number | boolean | string | undefined;

const pools = new Map<string, Question[]>();
async function loadPool(id: string, n: number) {
  const key = `${id}/${pad2(n)}`;
  const hit = pools.get(key);
  if (hit) return hit;
  const r = await fetch(`/study/${key}.json`);
  if (!r.ok) throw new Error(String(r.status));
  const list = (await r.json()) as Question[];
  pools.set(key, list);
  return list;
}

function deal(pool: Question[], n: number, review: (Question & { n: number })[]): Item[] {
  const reviewIds = new Set(review.map((r) => r.id));
  const fresh = shuffle(pool.filter((q) => !reviewIds.has(q.id))).slice(0, EXAM_SIZE - review.length);
  const items = [...fresh.map((q) => ({ q, n })), ...review.map((q) => ({ q: q as Question, n: q.n }))];
  return shuffle(items).map((it) => ({ ...it, order: it.q.t === "choice" && it.q.c ? shuffle(it.q.c.map((_, i) => i)) : [] }));
}

const correct = (it: Item, a: Answer) => {
  const { q } = it;
  if (a === undefined) return false;
  if (q.t === "choice") return it.order[a as number] === q.a;
  if (q.t === "ox") return a === q.a;
  return shortOk(String(a), q.a as string[]);
};

export function Practice({ id, n, total, nextHref }: { id: string; n: number; total: number; nextHref: string | null }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);
  const best = progressStore(id).use().best[n];

  const start = async () => {
    setLoading(true);
    try {
      const pool = await loadPool(id, n);
      setItems(deal(pool, n, n > 1 ? reviewPick(id, n, REVIEW) : []));
      setAnswers([]);
      setAt(0);
      setDone(false);
    } catch {
      toast("문제를 불러오지 못했어요..", "danger");
    } finally {
      setLoading(false);
    }
  };

  if (!items) {
    return (
      <div className="flex flex-wrap items-center gap-inline rounded-md border p-group">
        <Button onClick={start} disabled={loading}>{loading ? <Spinner size="sm" /> : "문제 풀기"}</Button>
        <span className="text-sm text-muted-foreground">{EXAM_SIZE}문제 · {PASS}개 맞히면 통과{best !== undefined && ` · 최고 ${best}/${EXAM_SIZE}`}</span>
        <Total n={n} total={total} nextHref={nextHref} />
      </div>
    );
  }

  if (done) {
    const oks = items.map((it, i) => correct(it, answers[i]));
    const score = oks.filter(Boolean).length;
    return (
      <section id="study-result" aria-label="결과" className="flex flex-col gap-group rounded-md border p-group">
        <div className="flex flex-wrap items-center gap-inline">
          <span className={cn("text-xl font-bold", score >= PASS ? "text-primary-text" : "text-danger")}>{score} / {EXAM_SIZE}</span>
          <span className="text-sm">{score >= PASS ? "통과했어요" : `통과하지 못했어요.. ${PASS}개부터 통과예요`}</span>
          <span className="ml-auto flex gap-inline">
            <Button variant="outline" onClick={start}>다시 풀기</Button>
            {score >= PASS && nextHref && <Button nativeButton={false} render={<Link href={nextHref} />}>다음 목차</Button>}
          </span>
        </div>
        <ol className="flex flex-col gap-inline">
          {items.map((it, i) => <ResultItem key={it.q.id} i={i} it={it} answer={answers[i]} ok={oks[i]} />)}
        </ol>
      </section>
    );
  }

  const it = items[at];
  const answer = answers[at];
  const set = (a: Answer) => setAnswers((list) => { const next = [...list]; next[at] = a; return next; });
  const last = at === items.length - 1;
  const submit = () => {
    const oks = items.map((x, i) => correct(x, answers[i]));
    saveResult(id, n, oks.filter(Boolean).length, items.map((x, i) => ({ q: x.q, n: x.n, ok: oks[i] })));
    setDone(true);
    requestAnimationFrame(() => document.getElementById("study-result")?.scrollIntoView({ block: "start" }));
  };
  const unanswered = items.filter((_, i) => answers[i] === undefined || answers[i] === "").length;

  return (
    <section aria-label="연습 문제" className="flex flex-col gap-group rounded-md border p-group">
      <div className="flex items-center gap-inline text-sm text-muted-foreground">
        <span className="tabular-nums">{at + 1} / {items.length}</span>
        {it.n !== n && <span>· 복습 {it.n}목차</span>}
      </div>
      <StepBar step={at + 1} total={items.length} label={`${at + 1}번 문제`} />
      <StudyHtml html={it.q.q} />
      {it.q.t === "choice" ? (
        <div className="flex flex-col gap-tight">
          {it.order.map((orig, i) => (
            <Button key={orig} variant="outline" aria-pressed={answer === i} onClick={() => set(i)} className="h-auto justify-start py-inline text-left whitespace-normal aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
              <span className="mr-inline tabular-nums">{i + 1}.</span>
              <StudyHtml inline html={it.q.c![orig]} />
            </Button>
          ))}
        </div>
      ) : it.q.t === "ox" ? (
        <div className="flex gap-inline">
          {[true, false].map((v) => (
            <Button key={String(v)} variant="outline" aria-pressed={answer === v} onClick={() => set(v)} className="h-12 w-20 text-lg aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">{v ? "O" : "X"}</Button>
          ))}
        </div>
      ) : (
        <Input aria-label="답" value={typeof answer === "string" ? answer : ""} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !last) setAt(at + 1); }} className="max-w-80" />
      )}
      <div className="flex flex-wrap items-center gap-inline">
        <Button variant="outline" disabled={at === 0} onClick={() => setAt(at - 1)}>이전</Button>
        {!last && <Button variant="outline" onClick={() => setAt(at + 1)}>다음</Button>}
        <span className="ml-auto flex items-center gap-inline">
          {unanswered > 0 && <span className="text-xs text-muted-foreground">안 푼 문제 {unanswered}</span>}
          <Button variant={last ? "default" : "outline"} onClick={submit}>채점</Button>
        </span>
      </div>
    </section>
  );
}

function Total({ n, total, nextHref }: { n: number; total: number; nextHref: string | null }) {
  return (
    <span className="ml-auto text-xs text-muted-foreground tabular-nums">
      {n} / {total}
      {nextHref && <Link href={nextHref} className="ml-inline text-primary-text hover:underline">다음 목차</Link>}
    </span>
  );
}

function ResultItem({ i, it, answer, ok }: { i: number; it: Item; answer: Answer; ok: boolean }) {
  const { q } = it;
  const mine = answer === undefined || answer === "" ? "" : q.t === "choice" ? (q.c?.[it.order[answer as number]] ?? "") : q.t === "ox" ? (answer ? "O" : "X") : String(answer).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
  return (
    <li className={cn("flex flex-col gap-inline rounded-md border p-group", !ok && "border-danger")}>
      <span className={cn("text-xs font-semibold", ok ? "text-primary-text" : "text-danger")}>{i + 1}. {ok ? "맞았어요" : "틀렸어요.."}</span>
      <StudyHtml html={q.q} />
      {!ok && <p className="text-sm"><span className="font-semibold">내 답</span> {mine ? <StudyHtml inline html={mine} /> : "-"}</p>}
      <p className="text-sm"><span className="font-semibold">정답</span> <StudyHtml inline html={answerHtml(q)} /></p>
      {q.e && <StudyHtml html={q.e} className="text-muted-foreground" />}
    </li>
  );
}
