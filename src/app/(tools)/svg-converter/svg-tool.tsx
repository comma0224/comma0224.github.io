"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { IntInput } from "@/components/kit/int-input";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { bytes, num } from "@/lib/format";
import { canvasBlob, CHECKER } from "@/lib/image";
import { cn } from "@/lib/utils";

type Format = "png" | "jpeg" | "webp";
const FORMATS = [{ value: "png", label: "PNG" }, { value: "jpeg", label: "JPG" }, { value: "webp", label: "WEBP" }] as const;
const SCALES = [1, 2, 3, 4];
const MAX_SIDE = 8192;
const MAX_FILE = 5 * 1024 * 1024;

interface Svg {
  width: number;
  height: number;
  /** 크기만 바꿔 다시 쓸 수 있게 viewBox·xmlns 를 맞춘 루트 */
  root: Element;
}

// '120' · '120px' 만 픽셀로 본다(%·em 은 알 수 없다)
const px = (v: string | null) => (v && /^\s*[\d.]+(px)?\s*$/.test(v) ? parseFloat(v) : null);

function readSvg(code: string): Svg | { error: string } | null {
  if (!code.trim()) return null;
  const doc = new DOMParser().parseFromString(code, "image/svg+xml");
  const root = doc.documentElement;
  if (doc.querySelector("parsererror") || root.nodeName.toLowerCase() !== "svg") return { error: "SVG 코드를 읽지 못했어요.. <svg> 로 시작하는지 확인해 주세요" };
  const box = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const vb = box?.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0 ? box : null;
  let width = px(root.getAttribute("width"));
  let height = px(root.getAttribute("height"));
  if (!width && !height) [width, height] = vb ? [vb[2], vb[3]] : [300, 150];
  else if (!width) width = vb ? (height! * vb[2]) / vb[3] : height!;
  else if (!height) height = vb ? (width * vb[3]) / vb[2] : width;
  if (!vb) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return { width: width!, height: height!, root };
}

async function rasterize(svg: Svg, width: number, format: Format, white: boolean) {
  const height = Math.max(1, Math.round((width * svg.height) / svg.width));
  const root = svg.root.cloneNode(true) as Element;
  root.setAttribute("width", String(width));
  root.setAttribute("height", String(height));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    if (white || format === "jpeg") {
      ctx.fillStyle = "white"; // 저장할 그림의 배경 — 화면 테마와 무관
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);
    return { blob: await canvasBlob(canvas, `image/${format}`, 0.92), width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Out = { key: string; url: string; blob: Blob; width: number; height: number } | { key: string; error: string };

export function SvgTool() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("image");
  const [width, setWidth] = useState<number | null>(null); // null 이면 SVG 크기 그대로
  const [format, setFormat] = useState<Format>("png");
  const [white, setWhite] = useState(false);
  const [out, setOut] = useState<Out | null>(null);

  const svg = useMemo(() => readSvg(code), [code]); // 큰 SVG 를 너비를 칠 때마다 다시 읽지 않게
  const parsed = svg && "root" in svg ? svg : null;
  const w = Math.round(width ?? parsed?.width ?? 0);
  const tooBig = !!parsed && (w > MAX_SIDE || (w * parsed.height) / parsed.width > MAX_SIDE);
  const key = JSON.stringify([code, w, format, white]);
  const current = out?.key === key ? out : null;

  useEffect(() => {
    if (!parsed || !w || tooBig) return;
    let alive = true;
    let url = "";
    rasterize(parsed, w, format, white)
      .then(({ blob, width, height }) => {
        url = URL.createObjectURL(blob);
        if (alive) setOut({ key, url, blob, width, height });
      })
      .catch(() => alive && setOut({ key, error: "이미지로 그리지 못했어요.. 바깥 파일을 불러오는 SVG 는 막힐 수 있어요" }));
    return () => {
      alive = false;
      setTimeout(() => url && URL.revokeObjectURL(url), 1000);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- parsed 는 code 로 정해진다 — key 에 모두 들어 있다
  }, [key]);

  async function open(file: File | undefined) {
    if (!file) return;
    if (!/svg/i.test(file.type) && !/\.svg$/i.test(file.name)) return toast("SVG 파일만 열 수 있어요..", "warning");
    if (file.size > MAX_FILE) return toast("5MB 이하 파일만 열 수 있어요..", "warning");
    setCode(await file.text());
    setName(file.name.replace(/\.svg$/i, "") || "image");
    setWidth(null);
  }

  const pressed = "aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text";

  return (
    <Columns>
      <Section title="SVG" action={
        <>
          <Button size="sm" variant="ghost" disabled={!code} onClick={() => { setCode(""); setWidth(null); }}>지우기</Button>
          <FileButton accept=".svg,image/svg+xml" label="열기" onFile={(f) => void open(f)} />
        </>
      }>
        <Textarea
          aria-label="SVG 코드"
          rows={10}
          spellCheck={false}
          className="font-mono text-xs"
          placeholder={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">…</svg>'}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const file = e.dataTransfer.files[0];
            if (!file) return;
            e.preventDefault();
            void open(file);
          }}
        />
        {svg && "error" in svg && <Notice variant="danger">{svg.error}</Notice>}
        {parsed && (
          <>
            <div className="flex flex-wrap items-center gap-inline">
              {SCALES.map((s) => (
                <Button key={s} size="sm" variant="outline" className={pressed} aria-pressed={w === Math.round(parsed.width * s)} onClick={() => setWidth(Math.round(parsed.width * s))}>{s}배</Button>
              ))}
              <span className="flex items-center gap-tight text-sm"><IntInput aria-label="너비(px)" min={1} max={MAX_SIDE} value={w} onChange={setWidth} />px 너비</span>
            </div>
            <div className="flex flex-wrap items-center gap-group">
              <Segmented options={FORMATS} value={format} onChange={setFormat} label="형식" />
              {format !== "jpeg" && <Check checked={white} onChange={setWhite}>흰 배경</Check>}
            </div>
            {tooBig && <Notice>한 변이 {num(MAX_SIDE)}px 를 넘지 않게 줄여 주세요</Notice>}
          </>
        )}
      </Section>

      <Section title="결과" action={
        <Button size="sm" disabled={!current || !("url" in current)} onClick={() => current && "url" in current && download(current.blob, `${name}.${format === "jpeg" ? "jpg" : format}`)}>저장</Button>
      }>
        {current && "url" in current ? (
          <>
            <div className={cn("flex min-h-40 items-center justify-center rounded-md border p-group", CHECKER)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 이미지 */}
              <img src={current.url} alt="바꾼 결과" className="max-h-80 max-w-full object-contain" />
            </div>
            <p className="text-xs text-muted-foreground">{current.width}×{current.height} · {bytes(current.blob.size)}</p>
          </>
        ) : current && "error" in current ? (
          <Notice variant="danger">{current.error}</Notice>
        ) : null}
      </Section>
    </Columns>
  );
}
