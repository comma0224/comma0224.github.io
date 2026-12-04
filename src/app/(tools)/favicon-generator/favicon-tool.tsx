"use client";

import { useEffect, useRef, useState } from "react";
import { ColorField } from "@/components/color-field";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { FileDrop } from "@/components/kit/file-drop";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { CHECKER, loadImage, packIco, pngBytes } from "@/lib/image";
import { cn } from "@/lib/utils";
import { zip } from "@/lib/zip";

type Kind = "text" | "image";
type Shape = "square" | "rounded" | "circle";
interface Spec { kind: Kind; text: string; bg: string; fg: string; shape: Shape; bitmap: ImageBitmap | null }

const KINDS = [{ value: "text", label: "글자" }, { value: "image", label: "이미지" }] as const;
const SHAPES = [{ value: "square", label: "네모" }, { value: "rounded", label: "둥근 네모" }, { value: "circle", label: "원" }] as const;
const PREVIEW = [16, 32, 48, 180];
const ICO = [16, 32, 48];
const PNGS: [string, number][] = [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]];
const FONT = 'Pretendard, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

const SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">`;
const MANIFEST = JSON.stringify({ icons: [{ src: "/icon-192.png", type: "image/png", sizes: "192x192" }, { src: "/icon-512.png", type: "image/png", sizes: "512x512" }] }, null, 2);

// 한 크기 아이콘 — 모양으로 자르고 배경·글자(가운데, 칸에 맞게 줄임) 또는 이미지(비율 유지)
function paint(canvas: HTMLCanvasElement, size: number, spec: Spec) {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  if (spec.shape === "circle") ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  else if (spec.shape === "rounded") ctx.roundRect(0, 0, size, size, size * 0.2);
  else ctx.rect(0, 0, size, size);
  ctx.clip();
  if (spec.kind === "text") {
    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, size, size);
    const text = spec.text.trim();
    if (text) {
      ctx.fillStyle = spec.fg;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      let px = size * 0.7;
      ctx.font = `700 ${px}px ${FONT}`;
      const width = ctx.measureText(text).width;
      const room = size * (spec.shape === "circle" ? 0.7 : 0.82);
      if (width > room) px *= room / width;
      ctx.font = `700 ${px}px ${FONT}`;
      const m = ctx.measureText(text);
      ctx.fillText(text, size / 2, size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); // 글자 실제 높이의 가운데
    }
  } else if (spec.bitmap) {
    const { width, height } = spec.bitmap;
    const scale = Math.min(size / width, size / height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(spec.bitmap, (size - width * scale) / 2, (size - height * scale) / 2, width * scale, height * scale);
  }
  ctx.restore();
}

async function png(size: number, spec: Spec) {
  const canvas = document.createElement("canvas");
  paint(canvas, size, spec);
  return pngBytes(canvas);
}
const ico = async (spec: Spec) => packIco(await Promise.all(ICO.map(async (size) => ({ size, png: await png(size, spec) }))));

export function FaviconTool() {
  const [spec, setSpec] = useState<Spec>({ kind: "text", text: "C", bg: "#1f2937", fg: "#ffffff", shape: "rounded", bitmap: null });
  const previews = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    previews.current.forEach((c, i) => c && paint(c, PREVIEW[i], spec));
  }, [spec]);

  const set = (patch: Partial<Spec>) => setSpec({ ...spec, ...patch });
  const ready = spec.kind === "text" ? Boolean(spec.text.trim()) : Boolean(spec.bitmap);

  async function pickImage(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      spec.bitmap?.close();
      set({ bitmap });
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  async function saveIco() {
    try {
      download(await ico(spec), "favicon.ico");
    } catch {
      toast("만들지 못했어요..", "danger");
    }
  }

  async function saveAll() {
    try {
      const files: [string, string | Uint8Array][] = [["favicon.ico", new Uint8Array(await (await ico(spec)).arrayBuffer())]];
      for (const [name, size] of PNGS) files.push([name, await png(size, spec)]);
      files.push(["manifest.webmanifest", MANIFEST], ["head.html", SNIPPET]);
      download(zip(files), "favicon.zip");
    } catch {
      toast("만들지 못했어요..", "danger");
    }
  }

  return (
    <Columns>
      <Section title="모양" action={<Segmented options={KINDS} value={spec.kind} onChange={(kind) => set({ kind })} label="종류" />}>
        {spec.kind === "text" ? (
          <>
            <Labeled label="글자(1~2자, 이모지 가능)"><Input className="max-w-40" maxLength={4} value={spec.text} onChange={(e) => set({ text: e.target.value })} /></Labeled>
            <div className="grid gap-group @md:grid-cols-2">
              <Labeled label="배경"><ColorField label="배경" value={spec.bg} onChange={(bg) => set({ bg })} /></Labeled>
              <Labeled label="글자"><ColorField label="글자" value={spec.fg} onChange={(fg) => set({ fg })} /></Labeled>
            </div>
          </>
        ) : spec.bitmap ? (
          <div className="flex flex-wrap items-center gap-inline text-sm">
            <span className="text-muted-foreground">{spec.bitmap.width}×{spec.bitmap.height}</span>
            <Button size="sm" variant="ghost" onClick={() => { spec.bitmap?.close(); set({ bitmap: null }); }}>다른 이미지</Button>
          </div>
        ) : (
          <FileDrop accept="image/*" onFiles={(f) => void pickImage(f[0])}>이미지 놓기 · 고르기</FileDrop>
        )}
        <Segmented options={SHAPES} value={spec.shape} onChange={(shape) => set({ shape })} label="모양" className="self-start" />
      </Section>

      <Section title="미리보기" action={
        <>
          <Button size="sm" variant="outline" disabled={!ready} onClick={() => void saveIco()}>ICO 저장</Button>
          <Button size="sm" disabled={!ready} onClick={() => void saveAll()}>모두 저장(zip)</Button>
        </>
      }>
        <div className={cn("flex flex-wrap items-end gap-group rounded-md border p-group", CHECKER)}>
          {PREVIEW.map((size, i) => (
            <div key={size} className="flex flex-col items-center gap-tight">
              <canvas ref={(el) => { previews.current[i] = el; }} aria-label={`${size}px 미리보기`} style={{ width: Math.min(size, 96), height: Math.min(size, 96) }} />
              <span className="font-mono text-xs text-neutral-500">{size}px</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-inline">
          <div className="flex items-center gap-inline">
            <h3 className="flex-1 text-sm font-medium">HTML</h3>
            <CopyButton text={SNIPPET} />
          </div>
          <pre className="overflow-x-auto rounded-md border p-group font-mono text-xs">{SNIPPET}</pre>
        </div>
      </Section>
    </Columns>
  );
}
