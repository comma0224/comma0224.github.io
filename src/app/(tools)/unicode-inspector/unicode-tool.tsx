"use client";

import { useDeferredValue, useState } from "react";
import { CopyButton } from "@/components/kit/copy-button";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { cleanText, hex, isHidden, kindOf, SPECIAL, utf8 } from "./chars";

const MAX_ROWS = 1000;

export function UnicodeTool() {
  const [text, setText] = useState("");
  const deferred = useDeferredValue(text);
  const chars = [...deferred];
  const cps = chars.map((c) => c.codePointAt(0) ?? 0);
  const hidden = cps.filter(isHidden).length;
  const decomposed = deferred !== deferred.normalize("NFC");
  const cleaned = cleanText(deferred);
  const shown = chars.slice(0, MAX_ROWS);

  return (
    <div className="flex flex-col gap-section">
      <Section
        title="입력"
        action={
          <div className="flex gap-tight">
            <Button size="sm" variant="ghost" disabled={!text} onClick={() => setText("")}>지우기</Button>
            <Button size="sm" variant="outline" disabled={cleaned === deferred} onClick={() => setText(cleaned)}>정리하기</Button>
            <CopyButton text={cleaned === deferred ? "" : cleaned} />
          </div>
        }
      >
        <Textarea aria-label="입력" rows={6} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        {deferred && (
          <div className="flex flex-wrap gap-x-group gap-y-tight text-sm tabular-nums">
            <span>코드 포인트 {num(chars.length)}개</span>
            <span>UTF-8 {num(new TextEncoder().encode(deferred).length)}바이트</span>
            <span className={cn(hidden > 0 && "font-medium text-warning")}>숨은 글자 {num(hidden)}개</span>
            {decomposed && <span className="font-medium text-warning">자소가 나뉜 한글(NFD)</span>}
          </div>
        )}
      </Section>
      {shown.length > 0 && (
        <Section title="글자별 코드">
          <SimpleTable
            head={["#", "글자", "코드", "UTF-8", "종류"]}
            tone={(i) => (isHidden(cps[i]) ? "primary" : undefined)}
            rows={shown.map((ch, i) => {
              const cp = cps[i];
              return [
                <span key="n" className="text-xs text-muted-foreground tabular-nums">{i + 1}</span>,
                cp in SPECIAL || cp < 0x20 ? <span key="c" className="text-xs text-muted-foreground">(안 보임)</span> : <span key="c" className="text-base">{ch}</span>,
                <span key="h" className="font-mono whitespace-nowrap">{hex(cp)}</span>,
                <span key="u" className="font-mono text-xs whitespace-nowrap">{utf8(ch)}</span>,
                <span key="k" className="text-xs">{kindOf(cp)}</span>,
              ];
            })}
          />
        </Section>
      )}
    </div>
  );
}
