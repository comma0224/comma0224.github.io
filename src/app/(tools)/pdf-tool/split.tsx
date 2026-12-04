"use client";

import { useEffect, useState } from "react";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { extract, formatRange, openPreview, parseRange, renderPage, splitEach } from "./pdf";
import { openSource, type Source, SourceBar } from "./pdf-file";

const MAX_THUMBS = 200; // 미리보기는 앞쪽 이만큼만(나머지는 번호만)

function parse(text: string, total: number): { pages: number[] } | { error: string } {
  try {
    return { pages: parseRange(text, total) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export function Split() {
  const [source, setSource] = useState<Source | null>(null);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [selected, setSelected] = useState<number[]>([]);
  const [rangeText, setRangeText] = useState<string | null>(null); // 직접 적은 범위 — null 이면 누른 쪽에서
  const [busy, setBusy] = useState(false);

  // 쪽 미리보기를 차례로 그린다 — 파일이 바뀌거나 화면을 떠나면 멈추고 정리
  useEffect(() => {
    if (!source) return;
    let stale = false;
    const urls: string[] = [];
    openPreview(source.data)
      .then(async ({ doc, close }) => {
        try {
          for (let p = 1; p <= Math.min(source.pages, MAX_THUMBS) && !stale; p++) {
            const url = await renderPage(doc, p, 112);
            urls.push(url);
            if (!stale) setThumbs((t) => ({ ...t, [p - 1]: url }));
          }
        } finally {
          close();
        }
      })
      .catch(() => !stale && toast("미리보기를 그리지 못했어요.. 나누기는 할 수 있어요", "warning"));
    return () => { stale = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [source]);

  async function open(file: File) {
    const s = await openSource(file);
    if (!s) return;
    setThumbs({}); setSelected([]); setRangeText(null); setSource(s);
  }
  const range = source && rangeText !== null ? parse(rangeText, source.pages) : null;
  // 직접 적은 범위는 적은 차례대로, 누른 쪽은 번호 차례대로
  const pages = range && "pages" in range ? range.pages : [...selected].sort((a, b) => a - b);
  const base = source?.name.replace(/\.pdf$/i, "") || "document";

  function toggle(i: number) {
    const set = new Set(pages);
    if (set.has(i)) set.delete(i); else set.add(i);
    setSelected([...set]);
    setRangeText(null);
  }
  async function save(kind: "extract" | "each") {
    if (!source) return;
    setBusy(true);
    try {
      if (kind === "extract") download(await extract(source.data, pages), `${base}-${formatRange(pages).replace(/[, ]+/g, "_")}.pdf`);
      else download(await splitEach(source.data, pages.length ? pages : Array.from({ length: source.pages }, (_, i) => i), base), `${base}-pages.zip`);
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="나누기">
      <SourceBar source={source} busy={busy} onOpen={(f) => void open(f)} onClear={() => setSource(null)} />
      {source && (
        <>
          <div className="flex flex-wrap items-center gap-inline">
            <Input aria-label="쪽" className="max-w-xs flex-1 font-mono" placeholder="1-3, 5, 8-" value={rangeText ?? formatRange(pages)}
              onChange={(e) => { setRangeText(e.target.value); const p = parse(e.target.value, source.pages); if ("pages" in p) setSelected(p.pages); }} />
            <Button size="sm" variant="ghost" onClick={() => { setSelected(Array.from({ length: source.pages }, (_, i) => i)); setRangeText(null); }}>모두 고르기</Button>
            <Button size="sm" variant="ghost" disabled={!pages.length} onClick={() => { setSelected([]); setRangeText(null); }}>고르기 풀기</Button>
          </div>
          {range && "error" in range && <p className="text-sm text-danger">{range.error}</p>}
          <div className="flex flex-wrap items-center gap-inline">
            <Button disabled={!pages.length || busy} onClick={() => save("extract")}>{pages.length ? `${pages.length}쪽 PDF` : "PDF"}</Button>
            <Button variant="outline" disabled={busy} onClick={() => save("each")}>한 쪽씩 나누기(zip)</Button>
            {busy && <Spinner size="sm" />}
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-inline">
            {Array.from({ length: source.pages }, (_, i) => (
              <button key={i} type="button" aria-pressed={pages.includes(i)} aria-label={`${i + 1}쪽`} onClick={() => toggle(i)}
                className="flex flex-col items-center gap-tight rounded-md border p-tight transition-colors hover:bg-muted aria-pressed:border-primary-text aria-pressed:bg-primary-soft">
                <span className="flex h-36 w-full items-center justify-center overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 그린 미리보기 */}
                  {thumbs[i] ? <img src={thumbs[i]} alt="" className="max-h-full max-w-full border" /> : i < MAX_THUMBS ? <Spinner size="sm" /> : null}
                </span>
                <span className="font-mono text-xs tabular-nums">{i + 1}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Section>
  );
}
