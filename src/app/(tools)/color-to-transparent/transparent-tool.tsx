"use client";

import { useEffect, useRef, useState } from "react";
import { ColorField } from "@/components/color-field";
import { Columns } from "@/components/kit/columns";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { SliderRow } from "@/components/kit/slider-row";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { toHex6 } from "@/lib/color";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { baseName, canvasBlob, canvasPoint, CHECKER, loadImage, toCanvas } from "@/lib/image";
import { inlineWorker } from "@/lib/inline-worker";
import { cn } from "@/lib/utils";

interface Source { name: string; size: number; width: number; height: number; pixels: Uint8ClampedArray<ArrayBuffer> }
interface Request { id: number; pixels: Uint8ClampedArray<ArrayBuffer>; color: [number, number, number]; tolerance: number }

// 고른 색과 가까운 픽셀을 투명하게 — 큰 사진은 수백 ms 걸려 Worker 에서(바깥 이름을 쓰지 않는다)
function transparentWorker() {
  const MAX_DIST = Math.sqrt(3 * 255 * 255);
  const FEATHER = 8; // 경계에서 이만큼(%)은 반투명으로 부드럽게(허용 범위가 더 작으면 그만큼만)
  const scope = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<Request>) => void) | null };
  scope.onmessage = (e) => {
    const { id, pixels, color: [r, g, b], tolerance } = e.data;
    const feather = Math.min(FEATHER, tolerance);
    for (let i = 0; i < pixels.length; i += 4) {
      const d = (Math.sqrt((pixels[i] - r) ** 2 + (pixels[i + 1] - g) ** 2 + (pixels[i + 2] - b) ** 2) / MAX_DIST) * 100;
      if (d <= tolerance) pixels[i + 3] = 0;
      else if (d < tolerance + feather) pixels[i + 3] = Math.round((pixels[i + 3] * (d - tolerance)) / feather);
    }
    scope.postMessage({ id, pixels }, [pixels.buffer]);
  };
}

const fromHex = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
let seq = 0;

export function TransparentTool() {
  const [source, setSource] = useState<Source | null>(null);
  const [color, setColor] = useState("#ffffff");
  const [tolerance, setTolerance] = useState(15);
  const [readyKey, setReadyKey] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const worker = useRef<Worker | null>(null);
  const key = source ? JSON.stringify([source.name, source.size, color, tolerance]) : "";

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      const { ctx } = toCanvas(bitmap, bitmap.width, bitmap.height);
      const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      setSource({ name: file.name, size: file.size, width: bitmap.width, height: bitmap.height, pixels: data });
      bitmap.close();
      setColor(toHex6({ r: data[0], g: data[1], b: data[2] })); // 왼쪽 위 모서리 색이 대개 배경
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  // 색·허용 범위가 멈추면 Worker 에서 처리해 미리 보기에 그린다
  useEffect(() => {
    if (!source) return;
    const timer = setTimeout(() => {
      const w = (worker.current ??= inlineWorker(transparentWorker));
      const id = ++seq;
      w.onmessage = (e: MessageEvent<{ id: number; pixels: Uint8ClampedArray<ArrayBuffer> }>) => {
        const el = canvas.current;
        if (e.data.id !== id || !el) return;
        el.width = source.width;
        el.height = source.height;
        el.getContext("2d")!.putImageData(new ImageData(e.data.pixels, source.width, source.height), 0, 0);
        setReadyKey(key);
      };
      const pixels = source.pixels.slice();
      w.postMessage({ id, pixels, color: fromHex(color), tolerance } satisfies Request, [pixels.buffer]);
    }, 120);
    return () => clearTimeout(timer);
  }, [key, source, color, tolerance]);

  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = null;
  }, []);

  // 미리 보기를 누른 자리의 원래 색을 지울 색으로
  function pickColor(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!source) return;
    const { x, y } = canvasPoint(e, source.width, source.height);
    const i = (y * source.width + x) * 4;
    setColor(toHex6({ r: source.pixels[i], g: source.pixels[i + 1], b: source.pixels[i + 2] }));
  }

  async function save() {
    if (!canvas.current || !source) return;
    try {
      download(await canvasBlob(canvas.current), `${baseName(source.name)}-transparent.png`);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  return (
    <Columns>
      <Section title="이미지" action={source && <Button size="sm" variant="ghost" onClick={() => setSource(null)}>다른 이미지</Button>}>
        {source ? (
          <>
            <div className="flex items-center gap-inline text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">지울 색</span>
              <ColorField label="지울 색" value={color} onChange={setColor} />
            </div>
            <SliderRow label="허용 범위" value={tolerance} min={0} max={60} unit="%" onChange={setTolerance} />
            <p className="text-xs break-all text-muted-foreground">{source.name} · {source.width}×{source.height} · {bytes(source.size)}</p>
          </>
        ) : (
          <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>이미지 놓기 · 고르기 · 붙여 넣기</FileDrop>
        )}
      </Section>
      <Section title="결과" action={source && <Button size="sm" disabled={readyKey !== key} onClick={() => void save()}>PNG 저장</Button>}>
        <div className={cn("flex justify-center rounded-md border", CHECKER, !source && "hidden")}>
          <canvas ref={canvas} aria-label="미리 보기 — 누르면 그 색을 지워요" title="누르면 그 색을 지워요" onClick={pickColor} className="max-h-96 max-w-full cursor-crosshair object-contain" />
        </div>
        {source && readyKey !== key && <p className="text-xs text-muted-foreground">처리하고 있어요.</p>}
      </Section>
    </Columns>
  );
}
