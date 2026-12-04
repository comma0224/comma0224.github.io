import type { ReactNode } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Notice } from "@/components/kit/notice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Misses, topMisses } from "./typing";


// 연습 결과 — 알림 + 기록 표 + 많이 틀린 글쇠 + 다시 하기·틀린 글쇠 연습
export function Result({ message, rows, misses, onRetry, onMissDrill, extra }: {
  message: string;
  rows: [string, ReactNode][];
  misses: Misses;
  onRetry: () => void;
  onMissDrill: (labels: string[]) => void;
  extra?: ReactNode;
}) {
  const top = topMisses(misses);
  return (
    <>
      <Notice variant="info">{message}</Notice>
      <InfoList items={rows} />
      <div className="flex flex-col gap-tight">
        <h3 className="text-sm font-medium">많이 틀린 글쇠</h3>
        {top.length ? (
          <div className="flex flex-wrap items-center gap-inline">
            {top.map(([label, n]) => <Badge key={label} variant="destructive" className="font-mono">{label} · {n}번</Badge>)}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">비어 있어요..</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-inline">
        <Button size="sm" onClick={onRetry}>다시 하기</Button>
        {extra}
        {top.length > 0 && <Button size="sm" variant="outline" onClick={() => onMissDrill(top.map(([l]) => l))}>틀린 글쇠 연습</Button>}
      </div>
    </>
  );
}
