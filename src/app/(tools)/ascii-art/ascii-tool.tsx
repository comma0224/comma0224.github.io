"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop } from "@/components/kit/file-drop";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { loadImage } from "@/lib/image";
import { FONTS, type FontName, imageToAscii, renderText } from "./ascii";

type Mode = "text" | "image";
const MODES = [{ value: "text", label: "글자" }, { value: "image", label: "사진" }] as const;
const FONT_OPTIONS = (Object.keys(FONTS) as FontName[]).map((f) => ({ value: f, label: f }));

export function AsciiTool() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("COMMA");
  const [font, setFont] = useState<FontName>("Standard");
  const [rendered, setRendered] = useState<{ key: string; output: string } | null>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [columns, setColumns] = useState(80);
  const [invert, setInvert] = useState(false);

  const textKey = `${font}\n${text}`;
  const hasKorean = /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(text);

  useEffect(() => {
    if (mode !== "text" || !text.trim()) return;
    let stale = false;
    const key = `${font}\n${text}`;
    renderText(text, font)
      .then((output) => !stale && setRendered({ key, output }))
      .catch(() => !stale && setRendered({ key, output: "" }));
    return () => {
      stale = true;
    };
  }, [mode, text, font]);

  const output = mode === "text" ? (text.trim() && rendered?.key === textKey ? rendered.output : "") : bitmap ? imageToAscii(bitmap, columns, invert) : "";

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const next = await loadImage(file);
      bitmap?.close();
      setBitmap(next);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  return (
    <Columns>
      <Section title="입력" action={<Segmented options={MODES} value={mode} onChange={setMode} label="종류" />}>
        {mode === "text" ? (
          <>
            <Input aria-label="글자" className="font-mono" maxLength={40} value={text} onChange={(e) => setText(e.target.value)} />
            <Pick aria-label="글꼴" className="w-48" options={FONT_OPTIONS} value={font} onChange={setFont} />
            {hasKorean && <Notice>한글은 바뀌지 않아요.. 영문·숫자로 적어 주세요</Notice>}
          </>
        ) : (
          <>
            {bitmap ? (
              <div className="flex flex-wrap items-center gap-inline">
                <FileButton accept="image/*" label="다른 사진" onFile={(f) => void pick(f)} />
                <span className="text-xs text-muted-foreground">{bitmap.width}×{bitmap.height}</span>
              </div>
            ) : (
              <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>사진 놓기 · 고르기</FileDrop>
            )}
            <SliderRow label="가로 글자" value={columns} min={20} max={200} onChange={setColumns} />
            <Check checked={invert} onChange={setInvert}>밝기 반전</Check>
          </>
        )}
      </Section>

      <Section title="결과" action={
        <>
          <CopyButton text={output} />
          <Button size="sm" variant="outline" disabled={!output} onClick={() => download(output, "ascii-art.txt")}><Download aria-hidden />저장</Button>
        </>
      }>
        {output && <pre className="max-h-[480px] overflow-auto rounded-md border p-group font-mono text-2xs leading-tight">{output}</pre>}
      </Section>
    </Columns>
  );
}
