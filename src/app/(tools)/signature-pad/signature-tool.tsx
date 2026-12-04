"use client";

import { Download, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/form";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { H, INKS, paint, type Point, trimmed, W } from "./canvas";

export function SignatureTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<Point[] | null>(null);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [ink, setInk] = useState(INKS[0]);
  const [weight, setWeight] = useState(3);
  const [trim, setTrim] = useState(true);
  const lineWidth = weight * 3;

  useEffect(() => {
    if (canvas.current) paint(canvas.current, strokes, ink.color, lineWidth);
  }, [strokes, ink, lineWidth]);

  function point(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }
  // 그리는 동안은 state 대신 ref 에 모으고 바로 그린다(움직일 때마다 다시 그리지 않게)
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current.push(point(e));
    paint(e.currentTarget, [...strokes, drawing.current], ink.color, lineWidth);
  }
  function end() {
    const s = drawing.current;
    if (s) setStrokes((list) => [...list, s]);
    drawing.current = null;
  }
  function save() {
    if (!canvas.current || !strokes.length) return;
    (trim ? trimmed(canvas.current, strokes, lineWidth) : canvas.current).toBlob((blob) => {
      if (!blob) return toast("저장하지 못했어요..", "danger");
      download(blob, "signature.png");
    }, "image/png");
  }

  return (
    <Section
      title="서명"
      action={
        <div className="flex gap-tight">
          <Button size="sm" variant="ghost" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}><Undo2 />되돌리기</Button>
          <Button size="sm" variant="ghost" disabled={!strokes.length} onClick={() => setStrokes([])}>지우기</Button>
          <Button size="sm" disabled={!strokes.length} onClick={save}><Download />PNG</Button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-inline">
        {INKS.map((i) => (
          <Button key={i.key} size="sm" variant="outline" aria-pressed={ink.key === i.key} onClick={() => setInk(i)} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
            <span className="size-3 rounded-full" style={{ background: i.color }} />{i.label}
          </Button>
        ))}
        <label className="flex min-w-40 flex-1 items-center gap-inline text-sm @md:max-w-60">
          <span className="shrink-0 text-muted-foreground">굵기</span>
          <Range size="sm" aria-label="굵기" min={1} max={6} value={weight} className="min-w-0 flex-1" onChange={(e) => setWeight(Number(e.target.value))} />
        </label>
        <Check checked={trim} onChange={setTrim}>여백 자르기</Check>
      </div>
      <div className="relative mx-auto w-full max-w-[720px]">
        {/* 잉크 색으로 저장되는 그림이라 칸은 늘 흰 바탕(어두운 테마에서도) */}
        <canvas
          ref={canvas}
          width={W}
          height={H}
          aria-label="서명 칸"
          className="block aspect-[5/2] w-full cursor-crosshair touch-none rounded-md border bg-white"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = [point(e)];
            paint(e.currentTarget, [...strokes, drawing.current], ink.color, lineWidth);
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
        <span className="pointer-events-none absolute right-[8%] bottom-[22%] left-[8%] border-b border-dashed border-neutral-300" />
      </div>
    </Section>
  );
}
