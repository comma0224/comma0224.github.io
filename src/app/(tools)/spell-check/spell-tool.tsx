"use client";

import { Fragment, useDeferredValue, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { check, fixAll } from "./rules";

const SAMPLE = "내일 뵈요. 몇일 걸려도 꼭 할께요. 어의없게 금새 끝나 버렸네요.";

export function SpellTool() {
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text);
  const hits = check(deferred);
  const fresh = deferred === text; // 고치기는 지금 글로 찾은 결과일 때만

  return (
    <Columns>
      <Section title="글" action={<div className="flex gap-tight"><Button size="sm" variant="ghost" onClick={() => setText(SAMPLE)}>예시 넣기</Button><CopyButton text={text} /></div>}>
        <Textarea aria-label="글" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
        {deferred && hits.length > 0 && (
          <div className="rounded-md border p-group text-sm leading-7 break-all whitespace-pre-wrap">
            {hits.map((h, i) => (
              <Fragment key={h.start}>
                {deferred.slice(i === 0 ? 0 : hits[i - 1].end, h.start)}
                <mark className="rounded-[2px] bg-warning-soft px-tight text-warning" title={`→ ${h.fix}`}>{h.text}</mark>
              </Fragment>
            ))}
            {deferred.slice(hits[hits.length - 1].end)}
          </div>
        )}
      </Section>
      <Section title={`찾은 곳 ${hits.length}`} action={<Button size="sm" disabled={!hits.length || !fresh} onClick={() => setText(fixAll(text, hits))}>모두 고치기</Button>}>
        {hits.length ? (
          <ul className="flex flex-col divide-y">
            {hits.map((h, i) => (
              <li key={h.start} className="flex items-start gap-inline py-inline">
                <div className="flex min-w-0 flex-1 flex-col gap-tight text-sm">
                  <span><span className="text-danger line-through">{h.text}</span> → <span className="font-semibold">{h.fix}</span></span>
                  <span className="text-xs text-muted-foreground">{h.why}</span>
                </div>
                <Button size="sm" variant="ghost" disabled={!fresh} onClick={() => setText(fixAll(text, [hits[i]]))}>고치기</Button>
              </li>
            ))}
          </ul>
        ) : deferred.trim() ? <EmptyState found /> : null}
      </Section>
    </Columns>
  );
}
