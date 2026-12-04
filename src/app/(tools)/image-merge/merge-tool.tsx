"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { FileDrop } from "@/components/kit/file-drop";
import { IntInput } from "@/components/kit/int-input";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes, num } from "@/lib/format";
import { canvasBlob, loadImage } from "@/lib/image";

const MAX_FILES = 20;
const MAX_SIDE = 16000; // 브라우저 캔버스 한 변 한계보다 조금 작게
const MAX_AREA = 100_000_000;

type Direction = "vertical" | "horizontal";
type Format = "png" | "jpeg";
const DIRECTIONS = [{ value: "vertical", label: "세로로" }, { value: "horizontal", label: "가로로" }] as const;
const FORMATS = [{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }] as const;

interface Item { id: number; file: File; url: string; bitmap: ImageBitmap }
interface Options {
  direction: Direction;
  fit: boolean; // 세로로 붙이면 너비를, 가로로 붙이면 높이를 가장 작은 사진에 맞춘다
  gap: number;
  white: boolean;
}

// 사진마다 놓일 자리와 전체 크기(너무 크면 전체를 같은 비율로 줄인다)
function layout(items: Item[], o: Options) {
  const v = o.direction === "vertical";
  const cross = (b: ImageBitmap) => (v ? b.width : b.height);
  const target = o.fit ? Math.min(...items.map((i) => cross(i.bitmap))) : 0;
  const sizes = items.map(({ bitmap: b }) => {
    const k = o.fit ? target / cross(b) : 1;
    return [b.width * k, b.height * k];
  });
  const along = sizes.reduce((s, [w, h]) => s + (v ? h : w), 0) + o.gap * (items.length - 1);
  const across = Math.max(...sizes.map(([w, h]) => (v ? w : h)));
  let [width, height] = v ? [across, along] : [along, across];
  const scale = Math.min(1, MAX_SIDE / width, MAX_SIDE / height, Math.sqrt(MAX_AREA / (width * height)));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));
  let pos = 0;
  const places = sizes.map(([w, h]) => {
    const x = v ? (across - w) / 2 : pos;
    const y = v ? pos : (across - h) / 2;
    pos += (v ? h : w) + o.gap;
    return [x * scale, y * scale, w * scale, h * scale] as const;
  });
  return { width, height, scale, places };
}

function render(canvas: HTMLCanvasElement, items: Item[], o: Options, format: Format) {
  const { width, height, places } = layout(items, o);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (o.white || format === "jpeg") {
    ctx.fillStyle = "white"; // 저장할 그림의 배경 — 화면 테마와 무관
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  items.forEach((item, i) => ctx.drawImage(item.bitmap, ...places[i]));
}

let nextId = 1;

export function MergeTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [o, setO] = useState<Options>({ direction: "vertical", fit: true, gap: 0, white: true });
  const [format, setFormat] = useState<Format>("png");
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef(0);

  useEffect(() => {
    if (canvas.current && items.length >= 2) render(canvas.current, items, o, format);
  }, [items, o, format]);

  async function add(file: File) {
    if (count.current >= MAX_FILES) return toast(`한 번에 ${MAX_FILES}장까지 붙일 수 있어요..`, "warning");
    count.current++;
    const id = nextId++; // 고른 차례 — 읽기는 작은 파일부터 끝나서 이 차례 자리에 넣는다
    try {
      const bitmap = await loadImage(file);
      const item = { id, file, url: URL.createObjectURL(file), bitmap };
      setItems((list) => {
        const at = list.findIndex((i) => i.id > id);
        return at < 0 ? [...list, item] : [...list.slice(0, at), item, ...list.slice(at)];
      });
    } catch (e) {
      count.current--;
      toast(`${file.name}: ${(e as Error).message}`, "danger");
    }
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...items];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    setItems(next);
  }

  function remove(list: Item[]) {
    list.forEach((i) => {
      URL.revokeObjectURL(i.url);
      i.bitmap.close();
    });
    count.current -= list.length;
    setItems(items.filter((i) => !list.includes(i)));
  }

  async function save() {
    if (!canvas.current) return;
    try {
      download(await canvasBlob(canvas.current, `image/${format}`, 0.92), `merged.${format === "jpeg" ? "jpg" : "png"}`);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  const info = items.length >= 2 ? layout(items, o) : null;

  return (
    <Columns>
      <Section title="사진" action={items.length > 0 && <Button size="sm" variant="ghost" onClick={() => remove(items)}>모두 빼기</Button>}>
        <FileDrop accept="image/*" multiple onFiles={(files) => files.forEach((f) => void add(f))}>사진 놓기 · 고르기(여러 장, 최대 {MAX_FILES}장)</FileDrop>
        {items.length > 0 && (
          <ol className="flex flex-col gap-inline">
            {items.map((item, index) => (
              <li key={item.id} className="flex items-center gap-inline rounded-md border p-tight">
                <span className="w-6 shrink-0 text-center font-mono text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일 미리보기 */}
                  <img src={item.url} alt="" className="max-h-full max-w-full" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-tight">
                  <span className="truncate text-sm">{item.file.name}</span>
                  <span className="text-xs text-muted-foreground">{item.bitmap.width}×{item.bitmap.height} · {bytes(item.file.size)}</span>
                </span>
                <Button size="icon-sm" variant="ghost" title="위로" aria-label="위로" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp aria-hidden /></Button>
                <Button size="icon-sm" variant="ghost" title="아래로" aria-label="아래로" disabled={index === items.length - 1} onClick={() => move(index, 1)}><ArrowDown aria-hidden /></Button>
                <RemoveButton label="빼기" onClick={() => remove([item])} />
              </li>
            ))}
          </ol>
        )}
      </Section>

      <Section title="결과" action={<Button size="sm" disabled={items.length < 2} onClick={() => void save()}>저장</Button>}>
        <div className="flex flex-wrap items-center gap-inline">
          <Segmented options={DIRECTIONS} value={o.direction} onChange={(direction) => setO({ ...o, direction })} label="붙이는 방향" />
          <Segmented options={FORMATS} value={format} onChange={setFormat} label="형식" />
        </div>
        <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
          <Labeled label="간격(px)"><IntInput aria-label="간격" min={0} max={500} value={o.gap} onChange={(gap) => setO({ ...o, gap })} /></Labeled>
          <Check checked={o.fit} onChange={(fit) => setO({ ...o, fit })}>크기 맞추기</Check>
          {format !== "jpeg" && <Check checked={o.white} onChange={(white) => setO({ ...o, white })}>흰 배경</Check>}
        </div>
        {info ? (
          <>
            <div className="flex max-h-[70vh] justify-center overflow-auto rounded-md border p-group">
              <canvas ref={canvas} aria-label="합친 사진 미리보기" className="block h-auto max-w-full object-contain" />
            </div>
            <p className="text-xs text-muted-foreground">
              {num(info.width)}×{num(info.height)}
              {info.scale < 1 && ` · 너무 커서 ${Math.round(info.scale * 100)}% 로 줄였어요`}
            </p>
          </>
        ) : (
          <EmptyState title="사진을 두 장 이상 골라 주세요" />
        )}
      </Section>
    </Columns>
  );
}
