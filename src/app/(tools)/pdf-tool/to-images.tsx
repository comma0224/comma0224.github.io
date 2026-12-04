"use client";

import { Download, Square } from "lucide-react";
import { useRef, useState } from "react";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { zip } from "@/lib/zip";
import { openPreview, pageName, pageToImage, parseRange } from "./pdf";
import { openSource, type Source, SourceBar } from "./pdf-file";

const FORMATS = [{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }] as const;
const DPIS = [{ value: "96", label: "화면 96dpi" }, { value: "150", label: "보통 150dpi" }, { value: "300", label: "인쇄 300dpi" }] as const;
// A4 한 쪽의 화소(백만) — 모두 합쳐 이보다 크면 오래 걸리고 메모리를 많이 써서 미리 알린다
const HEAVY = 300;
const megapixels = (pages: number, dpi: number) => (pages * 8.27 * 11.69 * dpi * dpi) / 1e6;

export function ToImages() {
  const [source, setSource] = useState<Source | null>(null);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [dpi, setDpi] = useState<"96" | "150" | "300">("150");
  const [rangeText, setRangeText] = useState("");
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const stopped = useRef(false);

  let pages: number[] = [];
  let rangeError = "";
  if (source) {
    try {
      pages = rangeText.trim() ? parseRange(rangeText, source.pages) : Array.from({ length: source.pages }, (_, i) => i);
    } catch (e) {
      rangeError = (e as Error).message;
    }
  }

  async function run() {
    if (!source || !pages.length) return;
    const base = source.name.replace(/\.pdf$/i, "") || "document";
    const ext = format === "png" ? "png" : "jpg";
    const digits = String(source.pages).length;
    setProgress([0, pages.length]);
    stopped.current = false;
    try {
      const { doc, close } = await openPreview(source.data);
      const files: [string, Uint8Array][] = [];
      try {
        for (const [i, index] of pages.entries()) {
          if (stopped.current) return;
          files.push([`${base}-${pageName(index + 1, digits)}.${ext}`, await pageToImage(doc, index + 1, Number(dpi), `image/${format}`)]);
          setProgress([i + 1, pages.length]);
        }
      } finally {
        close();
      }
      if (files.length === 1) download(new Blob([files[0][1].slice().buffer], { type: `image/${format}` }), files[0][0]);
      else download(zip(files), `${base}-images.zip`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "이미지로 바꾸지 못했어요..", "danger");
    } finally {
      setProgress(null);
    }
  }

  return (
    <Section title="PDF → 이미지">
      <SourceBar source={source} busy={!!progress} onOpen={(f) => void openSource(f).then((s) => { if (s) { setRangeText(""); setSource(s); } })} onClear={() => setSource(null)} />
      {source && (
        <>
          <Labeled label="쪽"><Input className="max-w-xs font-mono" placeholder={`1-${source.pages}`} value={rangeText} onChange={(e) => setRangeText(e.target.value)} /></Labeled>
          {rangeError && <p className="text-sm text-danger">{rangeError}</p>}
          <div className="flex flex-wrap gap-inline">
            <Segmented label="형식" value={format} options={FORMATS} onChange={setFormat} />
            <Segmented label="해상도" value={dpi} options={DPIS} onChange={setDpi} />
          </div>
          {megapixels(pages.length, Number(dpi)) > HEAVY && <p className="text-sm text-warning">쪽이 많아 오래 걸리고 메모리를 많이 써요. 해상도를 낮추거나 쪽을 나눠 주세요</p>}
          <div className="flex flex-wrap items-center gap-inline">
            <Button disabled={!pages.length || !!progress} onClick={run}><Download />{progress ? `바꾸는 중 ${progress[0]}/${progress[1]}` : `${pages.length}쪽${pages.length > 1 ? "(zip)" : ""}`}</Button>
            {progress && <Button variant="outline" onClick={() => { stopped.current = true; }}><Square />멈추기</Button>}
          </div>
        </>
      )}
    </Section>
  );
}
