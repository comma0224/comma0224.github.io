"use client";

import { ArrowDown, ArrowUp, FileOutput } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileDrop } from "@/components/kit/file-drop";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { imagesToPdf, moveItem, type PageFit } from "./pdf";

interface Item { id: number; file: File; url: string }
const MAX_FILES = 100;
const MAX_BYTES = 30 * 1024 * 1024;
const FITS = [{ value: "a4", label: "A4 에 맞추기" }, { value: "image", label: "이미지 크기 그대로" }] as const;

export function FromImages() {
  const [items, setItems] = useState<Item[]>([]);
  const [fit, setFit] = useState<PageFit>("a4");
  const [progress, setProgress] = useState<number | null>(null);
  const nextId = useRef(1);
  const list = useRef(items);
  useEffect(() => { list.current = items; });

  function add(files: File[]) {
    let next = list.current;
    for (const file of files) {
      if (!file.type.startsWith("image/")) { toast(`${file.name} 은 이미지가 아니에요..`, "warning"); continue; }
      if (file.size > MAX_BYTES) { toast(`${file.name} 은 30MB 를 넘어요..`, "warning"); continue; }
      if (next.length >= MAX_FILES) { toast(`한 번에 ${MAX_FILES}장까지 넣을 수 있어요..`, "warning"); break; }
      next = [...next, { id: nextId.current++, file, url: URL.createObjectURL(file) }];
    }
    list.current = next;
    setItems(next);
  }
  function remove(id: number) {
    setItems((l) => {
      const item = l.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return l.filter((i) => i.id !== id);
    });
  }
  async function run() {
    setProgress(0);
    try {
      download(await imagesToPdf(items.map((i) => i.file), fit, setProgress), "images.pdf");
    } catch (e) {
      toast(e instanceof Error ? e.message : "PDF 를 만들지 못했어요..", "danger");
    } finally {
      setProgress(null);
    }
  }

  return (
    <Section title="이미지 → PDF" action={items.length > 0 && <Button size="sm" variant="ghost" disabled={progress !== null} onClick={() => items.forEach((i) => remove(i.id))}>모두 빼기</Button>}>
      <FileDrop accept="image/*" multiple onFiles={add}>이미지 여러 장 놓기 · 고르기</FileDrop>
      {items.length > 0 && (
        <ol className="flex flex-col divide-y rounded-md border">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-center gap-inline p-inline">
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{index + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- 고른 사진 미리보기 */}
              <img src={item.url} alt="" className="size-12 shrink-0 rounded-[2px] border object-cover" />
              <span className="flex min-w-0 flex-1 flex-col gap-tight">
                <span className="truncate text-sm">{item.file.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{bytes(item.file.size)}</span>
              </span>
              <Button size="icon-sm" variant="ghost" aria-label="위로" disabled={index === 0} onClick={() => setItems((l) => moveItem(l, index, -1))}><ArrowUp /></Button>
              <Button size="icon-sm" variant="ghost" aria-label="아래로" disabled={index === items.length - 1} onClick={() => setItems((l) => moveItem(l, index, 1))}><ArrowDown /></Button>
              <RemoveButton label="빼기" onClick={() => remove(item.id)} />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-inline">
        <Segmented label="쪽 크기" value={fit} options={FITS} onChange={setFit} />
        <Button disabled={!items.length || progress !== null} onClick={run}><FileOutput />{progress !== null ? `만드는 중 ${progress}/${items.length}` : "PDF 만들기"}</Button>
      </div>
    </Section>
  );
}
