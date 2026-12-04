"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { copyText } from "@/components/kit/copy-button";
import { CopyRows } from "@/components/kit/copy-rows";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { formats, type Rgba, toHex6 } from "@/lib/color";
import { canvasPoint, CHECKER, loadImage, toCanvas } from "@/lib/image";
import { cn } from "@/lib/utils";

const PALETTE = 8;
const RECENT = 8;

// 작게 줄인 그림에서 비슷한 색끼리(채널당 5비트) 모아 많은 차례로, 서로 너무 비슷한 색은 건너뛴다
function palette(bitmap: ImageBitmap) {
  const scale = Math.min(1, 120 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const { data } = toCanvas(bitmap, w, h).ctx.getImageData(0, 0, w, h);
  const buckets = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
    const b = buckets.get(key) ?? [0, 0, 0, 0];
    b[0] += data[i];
    b[1] += data[i + 1];
    b[2] += data[i + 2];
    b[3] += 1;
    buckets.set(key, b);
  }
  const sorted = [...buckets.values()].sort((a, b) => b[3] - a[3]).map(([r, g, b, n]): Rgba => ({ r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), a: 1 }));
  const chosen: Rgba[] = [];
  for (const c of sorted) {
    if (chosen.every((p) => (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2 > 48 ** 2)) chosen.push(c);
    if (chosen.length >= PALETTE) break;
  }
  return chosen;
}

function Swatch({ color, label, onClick }: { color: Rgba; label: string; onClick: () => void }) {
  const hex = toHex6(color).toUpperCase();
  return (
    <button type="button" onClick={onClick} title={hex} aria-label={`${label} ${hex}`} className="flex flex-col items-center gap-tight rounded-md p-tight hover:bg-muted">
      <span className="size-10 rounded-md border" style={{ backgroundColor: hex }} />
      <span className="font-mono text-xs text-muted-foreground">{hex}</span>
    </button>
  );
}

interface Source { name: string; bitmap: ImageBitmap; colors: Rgba[] }

export function PickerTool() {
  const [source, setSource] = useState<Source | null>(null);
  const [picked, setPicked] = useState<Rgba | null>(null);
  const [recent, setRecent] = useState<Rgba[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!source || !c) return;
    c.width = source.bitmap.width;
    c.height = source.bitmap.height;
    c.getContext("2d", { willReadFrequently: true })!.drawImage(source.bitmap, 0, 0);
  }, [source]);

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      source?.bitmap.close();
      setSource({ name: file.name, bitmap, colors: palette(bitmap) });
      setPicked(null);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  function choose(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget;
    const { x, y } = canvasPoint(e, c.width, c.height);
    const [r, g, b, a] = c.getContext("2d", { willReadFrequently: true })!.getImageData(x, y, 1, 1).data;
    const color = { r, g, b, a: Math.round((a / 255) * 100) / 100 };
    setPicked(color);
    if (a === 0) return; // 투명한 곳은 색이 없어 최근 목록에 넣지 않는다
    setRecent([color, ...recent.filter((p) => toHex6(p) !== toHex6(color))].slice(0, RECENT));
  }

  const clear = () => {
    source?.bitmap.close();
    setSource(null);
    setPicked(null);
  };

  return (
    <Columns>
      <Section title="사진" action={source && <Button size="sm" variant="ghost" onClick={clear}>다른 사진</Button>}>
        {source ? (
          <div className={cn("flex justify-center rounded-md border", CHECKER)}>
            <canvas ref={canvas} aria-label="사진 — 눌러서 색을 골라요" title="눌러서 색을 골라요" className="block max-h-[60vh] max-w-full cursor-crosshair touch-none" onPointerDown={choose} />
          </div>
        ) : (
          <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>사진 놓기 · 고르기 · 붙여 넣기</FileDrop>
        )}
      </Section>

      <Section title="색">
        {source && (
          <>
            <div className="flex flex-col gap-inline">
              <h3 className="text-sm font-medium">대표 색</h3>
              <div className="flex flex-wrap gap-tight">
                {source.colors.map((c) => <Swatch key={toHex6(c)} color={c} label="대표 색" onClick={() => { setPicked(c); void copyText(toHex6(c).toUpperCase()); }} />)}
              </div>
            </div>
            {picked && (
              <div className="flex flex-col gap-inline">
                <h3 className="text-sm font-medium">고른 색</h3>
                <div className="h-16 rounded-md border" style={{ backgroundColor: toHex6(picked) }} />
                <CopyRows rows={formats(picked).map(({ label, value }) => [label, value] as const)} />
              </div>
            )}
            {recent.length > 0 && (
              <div className="flex flex-col gap-inline">
                <h3 className="text-sm font-medium">최근 고른 색</h3>
                <div className="flex flex-wrap gap-tight">
                  {recent.map((c) => <Swatch key={toHex6(c)} color={c} label="최근 고른 색" onClick={() => setPicked(c)} />)}
                </div>
              </div>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
