"use client";

import Link from "next/link";
import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pad2 } from "@/lib/format";
import { EXAM_SIZE, progressStore, type Wrong } from "./study";
import { StudyHtml } from "./study-html";

// 과목 첫 화면 — 목차(통과 표시·진도) · 오답 노트. 진도는 이 브라우저에만

type Tab = "list" | "wrong";
const TABS = [{ value: "list", label: "목차" }, { value: "wrong", label: "오답 노트" }] as const;

export function SubjectHome({ id, slug, chapters }: { id: string; slug: string; chapters: string[] }) {
  const [tab, setTab] = useState<Tab>("list");
  const progress = progressStore(id).use();
  const done = chapters.filter((_, i) => progress.best[i + 1] !== undefined).length;

  return (
    <div className="flex flex-col gap-group">
      <Segmented label="보기" options={TABS} value={tab} onChange={setTab} />
      {tab === "list" ? (
        <Section title={`목차 · ${done}/${chapters.length} 통과`}>
          <ProgressBar value={done / chapters.length} label="진도" />
          <ol className="flex flex-col divide-y rounded-md border">
            {chapters.map((title, i) => {
              const best = progress.best[i + 1];
              return (
                <li key={title}>
                  <Link href={`/${slug}/${i + 1}/`} className="flex min-h-11 items-center gap-inline px-group hover:bg-muted">
                    <span className="w-6 font-mono text-xs text-muted-foreground tabular-nums">{pad2(i + 1)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{title}</span>
                    {best !== undefined && <Badge title={`최고 ${best}/${EXAM_SIZE}`}>통과</Badge>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </Section>
      ) : (
        <WrongNote id={id} wrong={progress.wrong} chapters={chapters} />
      )}
    </div>
  );
}

const PAGE = 20;

function WrongNote({ id, wrong, chapters }: { id: string; wrong: Wrong[]; chapters: string[] }) {
  const [shown, setShown] = useState(PAGE);
  if (!wrong.length) return <EmptyState />;
  const clear = () => progressStore(id).set({ ...progressStore(id).get(), wrong: [] });
  return (
    <Section title={`오답 노트 · ${wrong.length}`} action={<Button size="sm" variant="ghost" onClick={clear}>비우기</Button>}>
      <ol className="flex flex-col gap-inline">
        {wrong.slice(0, shown).map((w) => <WrongItem key={w.id} w={w} chapter={chapters[w.n - 1]} />)}
      </ol>
      {shown < wrong.length && <Button variant="outline" onClick={() => setShown((s) => s + PAGE)}>더 보기</Button>}
    </Section>
  );
}

export function answerHtml(q: { t: string; a: unknown; c?: string[]; ah?: string }) {
  if (q.t === "choice") return q.c?.[q.a as number] ?? "";
  if (q.t === "ox") return q.a ? "O" : "X";
  return q.ah ?? "";
}

function WrongItem({ w, chapter }: { w: Wrong; chapter?: string }) {
  return (
    <li className="flex flex-col gap-inline rounded-md border p-group">
      <span className="text-xs text-muted-foreground">{w.n}. {chapter} · {w.count}번 틀림</span>
      <StudyHtml html={w.q} />
      {w.t === "choice" && w.c && (
        <ol className="flex flex-col gap-tight text-sm">
          {w.c.map((c, i) => (
            <li key={i} className={i === w.a ? "font-semibold text-primary-text" : undefined}>{i + 1}. <StudyHtml inline html={c} /></li>
          ))}
        </ol>
      )}
      <p className="text-sm"><span className="font-semibold">정답</span> <StudyHtml inline html={answerHtml(w)} /></p>
      {w.e && <StudyHtml html={w.e} className="text-muted-foreground" />}
    </li>
  );
}
