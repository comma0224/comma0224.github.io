"use client";

import { useEffect, useRef, useState } from "react";
import { ColorField } from "@/components/color-field";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { contrastRatio, isLighter } from "@/lib/color";
import { download } from "@/lib/download";
import { cn } from "@/lib/utils";

const FORMATS = [
  { value: "CODE128", label: "CODE128 · 영문·숫자·기호", sample: "COMMA-123456", rule: "영문·숫자·기호(한글 빼고)만 쓸 수 있어요" },
  { value: "EAN13", label: "EAN-13 · 국내 상품", sample: "880123456789", rule: "숫자 12자리나 검증 숫자가 맞는 13자리여야 해요" },
  { value: "EAN8", label: "EAN-8 · 작은 상품", sample: "1234567", rule: "숫자 7자리나 검증 숫자가 맞는 8자리여야 해요" },
  { value: "UPC", label: "UPC-A · 북미 상품", sample: "12345678999", rule: "숫자 11자리나 검증 숫자가 맞는 12자리여야 해요" },
  { value: "CODE39", label: "CODE39 · 대문자·숫자", sample: "COMMA-123", rule: "영문 대문자·숫자·공백과 - . $ / + % 만 쓸 수 있어요" },
  { value: "ITF14", label: "ITF-14 · 물류 상자", sample: "1001234500001", rule: "숫자 13자리나 검증 숫자가 맞는 14자리여야 해요" },
  { value: "codabar", label: "Codabar · 도서관·택배", sample: "A123456A", rule: "A·B·C·D 로 시작하고 끝나는 숫자여야 해요" },
] as const;
type Format = (typeof FORMATS)[number]["value"];

export function BarcodeTool() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [format, setFormat] = useState<Format>("CODE128");
  const [value, setValue] = useState<string>(FORMATS[0].sample);
  const [barWidth, setBarWidth] = useState(2);
  const [height, setHeight] = useState(100);
  const [showText, setShowText] = useState(true);
  const [dark, setDark] = useState("#111827");
  const [light, setLight] = useState("#ffffff");
  const [drawn, setDrawn] = useState<{ key: string; valid: boolean } | null>(null);

  const info = FORMATS.find((f) => f.value === format)!;
  const ratio = contrastRatio(dark, light);
  const text = value.trim();
  const key = JSON.stringify([text, format, barWidth, height, showText, dark, light]);
  const valid = drawn?.key === key ? drawn.valid : true;
  const ok = !!text && drawn?.key === key && drawn.valid;

  useEffect(() => {
    if (!text) return;
    let stale = false;
    void import("jsbarcode").then(({ default: JsBarcode }) => {
      if (stale || !svgRef.current) return;
      // 값이 형식에 안 맞으면 그리지 않고 valid(false) 를 부른다
      JsBarcode(svgRef.current, text, {
        format, width: barWidth, height, displayValue: showText, margin: 10, lineColor: dark, background: light, font: "monospace",
        valid: (v) => !stale && setDrawn({ key, valid: v }),
      });
    });
    return () => {
      stale = true;
    };
  }, [key, text, format, barWidth, height, showText, dark, light]);

  const name = `${format.toLowerCase()}-${text.replace(/[^a-zA-Z0-9-]+/g, "").slice(0, 40) || "barcode"}`;
  const svgText = () => new XMLSerializer().serializeToString(svgRef.current!);

  // SVG 를 2배 캔버스에 그려 PNG 로(인쇄·확대에도 선명하게)
  function savePng() {
    const svg = svgRef.current;
    if (!svg) return;
    const w = svg.width.baseVal.value;
    const h = svg.height.baseVal.value;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => blob && download(blob, `${name}.png`));
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText())}`;
  }

  return (
    <Columns>
      <Section title="내용">
        <div className="grid gap-group @md:grid-cols-2">
          <Labeled label="형식">
            <Pick options={FORMATS} value={format} onChange={(v) => { setFormat(v); setValue(FORMATS.find((f) => f.value === v)!.sample); }} />
          </Labeled>
          <Labeled label="값"><Input className="font-mono" value={value} onChange={(e) => setValue(e.target.value)} /></Labeled>
        </div>
        <div className="grid grid-cols-[auto_1fr_3.5rem] items-center gap-x-group gap-y-inline text-sm">
          <span>막대 굵기</span>
          <Range min={1} max={4} value={barWidth} onChange={(e) => setBarWidth(Number(e.target.value))} aria-label="막대 굵기" />
          <span className="text-right font-mono text-xs tabular-nums">{barWidth}px</span>
          <span>높이</span>
          <Range min={40} max={200} step={10} value={height} onChange={(e) => setHeight(Number(e.target.value))} aria-label="높이" />
          <span className="text-right font-mono text-xs tabular-nums">{height}px</span>
        </div>
        <Check checked={showText} onChange={setShowText}>값 글자 표시</Check>
        <div className="grid gap-group text-sm @md:grid-cols-2">
          <Labeled label="막대"><ColorField label="막대" value={dark} onChange={setDark} /></Labeled>
          <Labeled label="배경"><ColorField label="배경" value={light} onChange={setLight} /></Labeled>
        </div>
        {ratio < 3 ? <Notice>막대와 배경의 대비가 낮아 잘 안 읽힐 수 있어요</Notice> : isLighter(dark, light) && <Notice>막대가 배경보다 밝으면 못 읽는 기기가 있어요</Notice>}
      </Section>

      <Section title="미리보기">
        <div className={cn("flex justify-center overflow-x-auto rounded-md border p-group", !ok && "hidden")}>
          <svg ref={svgRef} className="h-auto max-w-full" />
        </div>
        {text && !valid && <Notice variant="danger">{info.value} 형식에 맞지 않는 값이에요.. {info.rule}</Notice>}
        <div className="flex flex-wrap gap-inline">
          <Button size="sm" disabled={!ok} onClick={savePng}>PNG 저장</Button>
          <Button size="sm" variant="outline" disabled={!ok} onClick={() => download(new Blob([svgText()], { type: "image/svg+xml" }), `${name}.svg`)}>SVG 저장</Button>
        </div>
      </Section>
    </Columns>
  );
}
