"use client";

import { ArrowDown, ArrowUp, Combine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileDrop } from "@/components/kit/file-drop";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { merge, moveItem, openPreview, renderPage } from "./pdf";
import { openSource, type Source } from "./pdf-file";

interface Item extends Source { id: number; thumb?: string }
const MAX_FILES = 50;

export function Merge() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const count = useRef(0);
  useEffect(() => { count.current = items.length; });
  // 여러 개를 한 번에 골라도 고른 차례대로 넣게 하나씩
  const queue = useRef(Promise.resolve());
  const add = (files: File[]) => files.forEach((f) => { queue.current = queue.current.then(() => addOne(f)); });

  async function addOne(file: File) {
    if (count.current >= MAX_FILES) return toast(`한 번에 ${MAX_FILES}개까지 합칠 수 있어요..`, "warning");
    const source = await openSource(file);
    if (!source) return;
    const id = nextId.current++;
    count.current++;
    setItems((list) => [...list, { ...source, id }]);
    // 첫 쪽 미리보기 — 실패해도 합치기는 된다
    try {
      const { doc, close } = await openPreview(source.data);
      const thumb = await renderPage(doc, 1, 48).finally(close);
      setItems((list) => (list.some((i) => i.id === id) ? list.map((i) => (i.id === id ? { ...i, thumb } : i)) : (URL.revokeObjectURL(thumb), list)));
    } catch {}
  }
  function remove(id: number) {
    setItems((list) => {
      const item = list.find((i) => i.id === id);
      if (item?.thumb) URL.revokeObjectURL(item.thumb);
      return list.filter((i) => i.id !== id);
    });
  }
  async function run() {
    setBusy(true);
    try {
      download(await merge(items.map((i) => i.data)), "merged.pdf");
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="합치기" action={items.length > 0 && <Button size="sm" variant="ghost" onClick={() => items.forEach((i) => remove(i.id))}>모두 빼기</Button>}>
      <FileDrop accept="application/pdf,.pdf" multiple onFiles={add}>PDF 여러 개 놓기 · 고르기</FileDrop>
      {items.length > 0 && (
        <ol className="flex flex-col divide-y rounded-md border">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-center gap-inline p-inline">
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{index + 1}</span>
              <span className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border">
                {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 그린 미리보기 */}
                {item.thumb ? <img src={item.thumb} alt="" className="max-h-full max-w-full" /> : <Spinner size="sm" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-tight">
                <span className="truncate text-sm">{item.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{item.pages}쪽 · {bytes(item.size)}</span>
              </span>
              <Button size="icon-sm" variant="ghost" aria-label="위로" disabled={index === 0} onClick={() => setItems((l) => moveItem(l, index, -1))}><ArrowUp /></Button>
              <Button size="icon-sm" variant="ghost" aria-label="아래로" disabled={index === items.length - 1} onClick={() => setItems((l) => moveItem(l, index, 1))}><ArrowDown /></Button>
              <RemoveButton label="빼기" onClick={() => remove(item.id)} />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-inline">
        <Button disabled={items.length < 2 || busy} onClick={run}><Combine />{busy ? "합치는 중" : "합치기"}</Button>
        {items.length > 0 && <span className="text-xs text-muted-foreground tabular-nums">{items.length}개 · 모두 {items.reduce((s, i) => s + i.pages, 0)}쪽</span>}
      </div>
    </Section>
  );
}
