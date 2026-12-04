"use client";

import { FileDrop } from "@/components/kit/file-drop";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { bytes } from "@/lib/format";
import { MAX_BYTES, pageCount } from "./pdf";

export interface Source { name: string; size: number; data: Uint8Array; pages: number }
export const isPdf = (f: File) => /\.pdf$/i.test(f.name) || f.type === "application/pdf";

/** PDF 한 개를 열어 쪽 수까지 읽는다 — 실패는 알림 */
export async function openSource(file: File): Promise<Source | null> {
  if (!isPdf(file)) return toast(`${file.name} 은 PDF 가 아니에요..`, "warning"), null;
  if (file.size > MAX_BYTES) return toast(`${file.name} 은 100MB 를 넘어요..`, "warning"), null;
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    return { name: file.name, size: file.size, data, pages: await pageCount(data) };
  } catch (e) {
    toast(`${file.name}: ${(e as Error).message}`, "danger");
    return null;
  }
}

/** 고른 파일 줄(이름·쪽·크기·다른 파일) 또는 놓는 칸 */
export function SourceBar({ source, busy, onOpen, onClear }: { source: Source | null; busy?: boolean; onOpen: (f: File) => void; onClear: () => void }) {
  if (!source) return <FileDrop accept="application/pdf,.pdf" onFiles={([f]) => onOpen(f)}>PDF 놓기 · 고르기</FileDrop>;
  return (
    <div className="flex flex-wrap items-center gap-inline">
      <span className="min-w-0 truncate text-sm">{source.name}</span>
      <span className="text-xs text-muted-foreground tabular-nums">{source.pages}쪽 · {bytes(source.size)}</span>
      <Button size="sm" variant="ghost" className="ml-auto" disabled={busy} onClick={onClear}>다른 파일</Button>
    </div>
  );
}
