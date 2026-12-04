"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { cutOut, type ModelId, MODELS, removeBackground, stopRemoval } from "@/lib/background-removal";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { baseName, canvasBlob, CHECKER, loadImage } from "@/lib/image";
import { cn } from "@/lib/utils";

type Background = "transparent" | "color";
type Phase = { type: "idle" } | { type: "loading"; loaded: number; total: number } | { type: "running" };
const MODEL_OPTIONS = (Object.keys(MODELS) as ModelId[]).map((id) => ({ value: id, label: MODELS[id].name }));
const BACKGROUNDS = [{ value: "transparent", label: "투명" }, { value: "color", label: "배경색" }] as const;

export function RemoverTool() {
  const [source, setSource] = useState<{ file: File; url: string; width: number; height: number } | null>(null);
  const [model, setModel] = useState<ModelId>("portrait");
  const [phase, setPhase] = useState<Phase>({ type: "idle" });
  const [cut, setCut] = useState<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const [background, setBackground] = useState<Background>("transparent");
  const [color, setColor] = useState("#ffffff");
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const busy = phase.type !== "idle";
  const ready = source && cut?.key === source.url ? cut : null;

  async function pick(file: File | undefined) {
    if (!file || busy) return;
    try {
      const bitmap = await loadImage(file);
      const { width, height } = bitmap;
      bitmap.close();
      if (source) URL.revokeObjectURL(source.url);
      setSource({ file, url: URL.createObjectURL(file), width, height });
      setCut(null);
      setError("");
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  function run() {
    if (!source || busy) return;
    const { url: key, file } = source;
    setError("");
    setPhase({ type: "loading", loaded: 0, total: 0 });
    removeBackground(model, file, (data) => {
      if (data.type === "loading") setPhase({ type: "loading", loaded: data.loaded, total: data.total });
      else if (data.type === "running") setPhase({ type: "running" });
      else if (data.type === "done") {
        // 잘라 낸 그림은 한 번만 만들어 둔다 — 배경색을 바꿀 때마다 사진을 다시 읽지 않게
        cutOut(file, data.mask).then((c) => setCut({ key, canvas: c })).catch(() => setError("결과를 그리지 못했어요.."));
        setPhase({ type: "idle" });
      } else {
        setError('배경을 지우지 못했어요.. 인터넷 연결을 확인하고 다시 해 주세요. 계속 안 되면 "인물" 모델로 해 보세요');
        setPhase({ type: "idle" });
      }
    });
  }

  function stop() {
    stopRemoval();
    setPhase({ type: "idle" });
  }

  // 결과 그리기 — 배경색이면 아래에 색을 깔고 잘라 낸 그림을 올린다
  useEffect(() => {
    const el = canvas.current;
    if (!el || !ready) return;
    el.width = ready.canvas.width;
    el.height = ready.canvas.height;
    const ctx = el.getContext("2d")!;
    if (background === "color") {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, el.width, el.height);
    }
    ctx.drawImage(ready.canvas, 0, 0);
  }, [ready, background, color]);

  async function save() {
    if (!source || !canvas.current) return;
    download(await canvasBlob(canvas.current), `${baseName(source.file.name)}-nobg.png`);
  }

  const loadPercent = phase.type === "loading" && phase.total ? phase.loaded / phase.total : 0;

  return (
    <Columns>
      <Section title="사진" action={source && <FileButton accept="image/*" label="다른 사진" onFile={(f) => void pick(f)} />}>
        {source ? (
          <div className="flex justify-center rounded-md border p-group">
            {/* eslint-disable-next-line @next/next/no-img-element -- 고른 사진 미리보기 */}
            <img src={source.url} alt="고른 사진" className="max-h-96 max-w-full object-contain" />
          </div>
        ) : (
          <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>사진 놓기 · 고르기 · 붙여 넣기</FileDrop>
        )}
        <div className="flex flex-wrap items-center gap-inline">
          <Segmented options={MODEL_OPTIONS} value={model} onChange={(m) => !busy && setModel(m)} label="모델" />
          <Button size="sm" disabled={!source || busy} onClick={run}>{busy ? "지우는 중" : "배경 지우기"}</Button>
          {busy && <Button size="sm" variant="outline" onClick={stop}>멈추기</Button>}
        </div>
        {phase.type === "loading" && (
          <div className="flex flex-col gap-tight">
            <span className="text-xs text-muted-foreground">모델 받는 중({MODELS[model].size}){phase.total ? ` · ${bytes(phase.loaded)} / ${bytes(phase.total)}` : ""}</span>
            <ProgressBar value={loadPercent} label="모델 받기" />
          </div>
        )}
        {phase.type === "running" && <span className="text-xs text-muted-foreground">배경을 지우고 있어요.</span>}
        {error && <Notice variant="danger">{error}</Notice>}
      </Section>

      <Section title="결과" action={<Button size="sm" variant="outline" disabled={!ready} onClick={() => void save()}>저장</Button>}>
        {ready && (
          <>
            <div className={cn("flex justify-center rounded-md border p-group", background === "transparent" && CHECKER)}>
              <canvas ref={canvas} className="max-h-96 max-w-full object-contain" />
            </div>
            <div className="flex flex-wrap items-center gap-inline">
              <Segmented options={BACKGROUNDS} value={background} onChange={setBackground} label="배경" />
              {background === "color" && <input type="color" aria-label="배경색" value={color} onChange={(e) => setColor(e.target.value)} className="size-8 cursor-pointer rounded-md border border-input bg-transparent" />}
            </div>
          </>
        )}
      </Section>
    </Columns>
  );
}
