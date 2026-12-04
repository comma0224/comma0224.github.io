"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/form";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { SliderRow } from "@/components/kit/slider-row";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { loadImage, saveEdited } from "@/lib/image";

const FONT = 'Pretendard, system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

interface Source { name: string; type: string; bitmap: ImageBitmap }
interface Style {
  text: string;
  size: number; // 사진 짧은 변의 %
  color: string;
  outline: boolean;
  x: number; // 글 가운데 자리(0~1)
  y: number;
}

// 밝은 글자엔 검은 테두리, 어두운 글자엔 흰 테두리
function outlineOf(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#000000" : "#ffffff";
}

function render(canvas: HTMLCanvasElement, { bitmap }: Source, s: Style) {
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  if (!s.text.trim()) return;
  const lines = s.text.split("\n");
  const px = (Math.min(bitmap.width, bitmap.height) * s.size) / 100;
  ctx.font = `700 ${px}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = px / 8;
  ctx.strokeStyle = outlineOf(s.color);
  ctx.fillStyle = s.color;
  const lineHeight = px * 1.25;
  const top = s.y * bitmap.height - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    const y = top + i * lineHeight;
    if (s.outline) ctx.strokeText(line, s.x * bitmap.width, y);
    ctx.fillText(line, s.x * bitmap.width, y);
  });
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function TextTool() {
  const [source, setSource] = useState<Source | null>(null);
  const [style, setStyle] = useState<Style>({ text: "", size: 10, color: "#ffffff", outline: true, x: 0.5, y: 0.85 });
  const [dragging, setDragging] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (source && canvas.current) render(canvas.current, source, style);
  }, [source, style]);

  const set = (patch: Partial<Style>) => setStyle({ ...style, ...patch });

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      source?.bitmap.close();
      setSource({ name: file.name, type: file.type, bitmap });
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    set({ x: clamp01((e.clientX - rect.left) / rect.width), y: clamp01((e.clientY - rect.top) / rect.height) });
  }

  const save = () => {
    if (canvas.current && source) saveEdited(canvas.current, source, "text").catch((e: Error) => toast(e.message, "danger"));
  };
  const clear = () => {
    source?.bitmap.close();
    setSource(null);
  };

  return (
    <Section title="사진" action={source && (
      <>
        <Button size="sm" variant="ghost" onClick={clear}>다른 사진</Button>
        <Button size="sm" disabled={!style.text.trim()} onClick={save}>저장</Button>
      </>
    )}>
      {source ? (
        <>
          <Textarea aria-label="넣을 글" rows={2} value={style.text} placeholder="넣을 글" onChange={(e) => set({ text: e.target.value })} />
          <div className="flex flex-wrap items-center gap-x-group gap-y-inline text-sm">
            <div className="min-w-48 flex-1 @md:max-w-xs"><SliderRow label="크기" value={style.size} min={3} max={30} unit="%" onChange={(size) => set({ size })} /></div>
            <label className="flex items-center gap-inline">
              <span className="text-muted-foreground">색</span>
              <input type="color" aria-label="글자색" value={style.color} onChange={(e) => set({ color: e.target.value })} className="size-8 cursor-pointer rounded-md border border-input bg-transparent" />
            </label>
            <Check checked={style.outline} onChange={(outline) => set({ outline })}>테두리</Check>
          </div>
          <div className="flex justify-center rounded-md border">
            <canvas
              ref={canvas}
              aria-label="사진 — 누르거나 끌어서 글 자리를 옮겨요"
              title="누르거나 끌어서 글 자리를 옮겨요"
              className="block max-h-[70vh] max-w-full cursor-move touch-none"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(true);
                move(e);
              }}
              onPointerMove={(e) => dragging && move(e)}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
            />
          </div>
          <p className="text-xs text-muted-foreground">{source.bitmap.width}×{source.bitmap.height}</p>
        </>
      ) : (
        <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>사진 놓기 · 고르기 · 붙여 넣기</FileDrop>
      )}
    </Section>
  );
}
