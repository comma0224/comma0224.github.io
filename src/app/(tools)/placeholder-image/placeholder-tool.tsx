"use client";

import { useState } from "react";
import { ColorField } from "@/components/color-field";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { num } from "@/lib/format";

const MAX = 4000;
const PRESETS = [
  { label: "1200×630 링크 미리보기", w: 1200, h: 630 },
  { label: "1080×1080 정사각", w: 1080, h: 1080 },
  { label: "1920×1080 16:9", w: 1920, h: 1080 },
  { label: "728×90 배너", w: 728, h: 90 },
  { label: "400×300", w: 400, h: 300 },
];

const escapeXml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function makeSvg(w: number, h: number, bg: string, fg: string, label: string) {
  const size = Math.max(10, Math.round(Math.min(w / Math.max(4, label.length * 0.62), h / 3)));
  const text = `<text x="50%" y="50%" fill="${fg}" font-family="Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" font-size="${size}" font-weight="600" text-anchor="middle" dominant-baseline="central">${escapeXml(label)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/>${text}</svg>`;
}
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

async function toPng(svg: string, w: number, h: number) {
  const img = new Image();
  img.src = svgUrl(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
}

export function PlaceholderTool() {
  const [w, setW] = useState(1200);
  const [h, setH] = useState(630);
  const [bg, setBg] = useState("#e5e7eb");
  const [fg, setFg] = useState("#6b7280");
  const [label, setLabel] = useState("");

  const svg = makeSvg(w, h, bg, fg, label.trim() || `${w}×${h}`);
  const name = `placeholder-${w}x${h}`;

  async function savePng() {
    const blob = await toPng(svg, w, h).catch(() => null);
    if (blob) download(blob, `${name}.png`);
    else toast("PNG 로 만들지 못했어요..", "danger");
  }

  return (
    <Columns>
      <Section title="설정">
        <div className="flex flex-wrap gap-inline">
          {PRESETS.map((p) => (
            <Button key={p.label} size="sm" variant="outline" aria-pressed={w === p.w && h === p.h}
              className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
              onClick={() => { setW(p.w); setH(p.h); }}>
              {p.label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-group">
          <Labeled label="가로(px)"><IntInput aria-label="가로" min={1} max={MAX} value={w} onChange={setW} className="w-24" /></Labeled>
          <Labeled label="세로(px)"><IntInput aria-label="세로" min={1} max={MAX} value={h} onChange={setH} className="w-24" /></Labeled>
        </div>
        <Labeled label="글자"><Input className="max-w-60" maxLength={40} value={label} placeholder={`${w}×${h}`} onChange={(e) => setLabel(e.target.value)} /></Labeled>
        <div className="grid gap-group @md:grid-cols-2">
          <Labeled label="배경"><ColorField label="배경" value={bg} onChange={setBg} /></Labeled>
          <Labeled label="글자색"><ColorField label="글자색" value={fg} onChange={setFg} /></Labeled>
        </div>
      </Section>

      <Section title="미리보기">
        <div className="flex items-center justify-center rounded-md border p-group">
          {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 SVG */}
          <img src={svgUrl(svg)} alt={`${w}×${h} 자리 이미지`} className="h-auto max-h-96 max-w-full object-contain" />
        </div>
        <p className="text-xs text-muted-foreground">{num(w)} × {num(h)}px</p>
        <div className="flex flex-wrap gap-inline">
          <Button size="sm" onClick={() => void savePng()}>PNG 저장</Button>
          <Button size="sm" variant="outline" onClick={() => download(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`)}>SVG 저장</Button>
          <CopyButton text={svgUrl(svg)} label="data URI 복사" />
        </div>
      </Section>
    </Columns>
  );
}
