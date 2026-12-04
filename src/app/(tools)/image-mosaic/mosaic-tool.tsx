"use client";

import { Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { loadImage, saveEdited } from "@/lib/image";

type Mode = "mosaic" | "black" | "blur";
const MODES = [{ value: "mosaic", label: "모자이크" }, { value: "blur", label: "흐리게" }, { value: "black", label: "검게 칠하기" }] as const;

interface Rect { x: number; y: number; w: number; h: number }
interface Op extends Rect { mode: Mode; size: number } // size: 모자이크 칸·흐림 반지름(px)
interface Source { name: string; type: string; bitmap: ImageBitmap }

// 두 점으로 사각형(이미지 밖은 잘라 낸다)
function rectOf(a: [number, number], b: [number, number], width: number, height: number): Rect {
  const x = Math.max(0, Math.min(a[0], b[0]));
  const y = Math.max(0, Math.min(a[1], b[1]));
  return { x, y, w: Math.min(width, Math.max(a[0], b[0])) - x, h: Math.min(height, Math.max(a[1], b[1])) - y };
}

// 원본 위에 가린 곳을 차례로 — 모자이크는 작게 줄였다가 매끄럽게 하지 않고 다시 키운다
function render(canvas: HTMLCanvasElement, bitmap: ImageBitmap, ops: Op[]) {
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  for (const op of ops) {
    const x = Math.round(op.x);
    const y = Math.round(op.y);
    const w = Math.max(1, Math.round(op.w));
    const h = Math.max(1, Math.round(op.h));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip(); // 끝 칸·번진 흐림이 영역 밖으로 넘치지 않게
    if (op.mode === "black") {
      ctx.fillStyle = "black"; // 저장할 그림이라 화면 테마와 무관
      ctx.fillRect(x, y, w, h);
    } else if (op.mode === "blur") {
      // 가장자리가 비어 흐려지지 않게 둘레까지 떠서 흐린다
      const pad = op.size * 2;
      const part = document.createElement("canvas");
      part.width = w + pad * 2;
      part.height = h + pad * 2;
      part.getContext("2d")!.drawImage(canvas, x - pad, y - pad, part.width, part.height, 0, 0, part.width, part.height);
      ctx.filter = `blur(${op.size}px)`;
      ctx.drawImage(part, x - pad, y - pad);
    } else {
      const small = document.createElement("canvas");
      small.width = Math.max(1, Math.ceil(w / op.size));
      small.height = Math.max(1, Math.ceil(h / op.size));
      small.getContext("2d")!.drawImage(canvas, x, y, w, h, 0, 0, small.width, small.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small, 0, 0, small.width, small.height, x, y, small.width * op.size, small.height * op.size);
    }
    ctx.restore();
  }
}

export function MosaicTool() {
  const [source, setSource] = useState<Source | null>(null);
  const [ops, setOps] = useState<Op[]>([]);
  const [mode, setMode] = useState<Mode>("mosaic");
  const [strength, setStrength] = useState(3);
  const [drag, setDrag] = useState<{ start: [number, number]; end: [number, number] } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (source && canvas.current) render(canvas.current, source.bitmap, ops);
  }, [source, ops]);

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      source?.bitmap.close();
      setSource({ name: file.name, type: file.type, bitmap });
      setOps([]);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  // 화면 좌표 → 이미지 픽셀 좌표
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect();
    const { width, height } = source!.bitmap;
    return [((e.clientX - rect.left) / rect.width) * width, ((e.clientY - rect.top) / rect.height) * height];
  }

  function finishDrag() {
    if (!drag || !source) return setDrag(null);
    const { width, height } = source.bitmap;
    const r = rectOf(drag.start, drag.end, width, height);
    setDrag(null);
    if (r.w < 4 || r.h < 4) return; // 너무 작게 그린 건 실수로 본다
    const long = Math.max(width, height);
    const size = mode === "blur" ? Math.max(2, Math.round((long * strength) / 200)) : Math.max(4, Math.round((long * strength) / 100));
    setOps([...ops, { ...r, mode, size }]);
  }

  const save = () => {
    if (canvas.current && source) saveEdited(canvas.current, source, "mosaic").catch((e: Error) => toast(e.message, "danger"));
  };
  const clear = () => {
    source?.bitmap.close();
    setSource(null);
    setOps([]);
  };

  const box = drag && source ? rectOf(drag.start, drag.end, source.bitmap.width, source.bitmap.height) : null;
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;

  return (
    <Section title="사진" action={source && (
      <>
        <Button size="sm" variant="ghost" onClick={clear}>다른 사진</Button>
        <Button size="sm" onClick={save}>저장</Button>
      </>
    )}>
      {source ? (
        <>
          <div className="flex flex-wrap items-center gap-inline">
            <Segmented options={MODES} value={mode} onChange={setMode} label="가리는 방법" />
            {mode !== "black" && <div className="min-w-48 flex-1 @md:max-w-xs"><SliderRow label="세기" value={strength} min={1} max={8} onChange={setStrength} /></div>}
            <span className="ml-auto flex gap-inline">
              <Button size="sm" variant="ghost" disabled={!ops.length} onClick={() => setOps(ops.slice(0, -1))}><Undo2 aria-hidden />되돌리기</Button>
              <Button size="sm" variant="ghost" disabled={!ops.length} onClick={() => setOps([])}>모두 지우기</Button>
            </span>
          </div>
          <div className="flex justify-center rounded-md border">
            <div className="relative">
              <canvas
                ref={canvas}
                aria-label="사진 — 끌어서 가릴 곳을 그려요"
                title="끌어서 가릴 곳을 그려요"
                className="block max-h-[70vh] max-w-full cursor-crosshair touch-none"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const p = point(e);
                  setDrag({ start: p, end: p });
                }}
                onPointerMove={(e) => drag && setDrag({ ...drag, end: point(e) })}
                onPointerUp={finishDrag}
                onPointerCancel={() => setDrag(null)}
              />
              {box && (
                <div className="pointer-events-none absolute border-2 border-primary bg-primary/20"
                  style={{ left: pct(box.x, source.bitmap.width), top: pct(box.y, source.bitmap.height), width: pct(box.w, source.bitmap.width), height: pct(box.h, source.bitmap.height) }} />
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">가린 곳 {ops.length}개 · {source.bitmap.width}×{source.bitmap.height}</p>
        </>
      ) : (
        <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>사진 놓기 · 고르기 · 붙여 넣기</FileDrop>
      )}
    </Section>
  );
}
