"use client";

import { useDeferredValue, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Labeled } from "@/components/kit/labeled";
import { StatTiles } from "@/components/kit/stat-tiles";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { manuscriptSheets } from "./manuscript";

const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
/** 보이는 글자 수 — 이모지·결합 문자는 한 글자, 줄바꿈(\r\n)도 한 글자 */
const chars = (text: string) => {
  let n = 0;
  for (const _ of segmenter.segment(text.replace(/\r\n/g, "\n"))) n++; // eslint-disable-line @typescript-eslint/no-unused-vars
  return n;
};

function count(text: string) {
  const trimmed = text.trim();
  const plain = text.replace(/\r\n/g, "\n");
  return {
    withSpace: chars(text),
    withoutSpace: chars(text.replace(/\s/g, "")),
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    lines: text ? text.split(/\r?\n/).length : 0,
    paragraphs: trimmed ? trimmed.split(/(?:\r?\n\s*){2,}/).length : 0,
    utf8: new TextEncoder().encode(plain).length,
    // 영문·숫자 밖은 2바이트(EUC-KR — 옛 시스템·문자 메시지)
    euckr: [...plain].reduce((s, c) => s + (c.charCodeAt(0) < 0x80 ? 1 : 2), 0),
    sheets: manuscriptSheets(text),
  };
}

export function CounterTool() {
  const [text, setText] = useState("");
  const [goal, setGoal] = useState(0);
  // 긴 글을 붙여 넣어도 입력이 끊기지 않게 세기는 한 박자 늦게
  const s = count(useDeferredValue(text));
  const over = goal > 0 && s.withSpace > goal;

  return (
    <Columns>
      <Section title="입력" action={<div className="flex gap-tight"><Button size="sm" variant="ghost" disabled={!text} onClick={() => setText("")}>지우기</Button><CopyButton text={text} /></div>}>
        <Textarea aria-label="입력" rows={16} value={text} onChange={(e) => setText(e.target.value)} />
      </Section>
      <Section title="결과">
        <StatTiles items={[
          ["공백 포함", num(s.withSpace), "자"], ["공백 제외", num(s.withoutSpace), "자"], ["단어", num(s.words), "개"],
          ["줄", num(s.lines), "줄"], ["문단", num(s.paragraphs), "개"], ["UTF-8", num(s.utf8), "바이트"],
          ["한글 2바이트", num(s.euckr), "바이트"], ["원고지 200자", num(s.sheets.sheets200), "매"], ["원고지 400자", num(s.sheets.sheets400), "매"],
        ]} />
        <Labeled label="목표 글자 수(공백 포함)">
          <IntInput value={goal} onChange={setGoal} min={0} max={1_000_000} />
        </Labeled>
        {goal > 0 && (
          <>
            <ProgressBar value={s.withSpace / goal} label="목표 대비" tone={over ? "danger" : undefined} />
            <span className={cn("text-sm tabular-nums", over ? "text-danger" : "text-muted-foreground")}>
              {over ? `${num(s.withSpace - goal)}자 넘었어요..` : `${num(goal - s.withSpace)}자 남았어요`}
            </span>
          </>
        )}
      </Section>
    </Columns>
  );
}
