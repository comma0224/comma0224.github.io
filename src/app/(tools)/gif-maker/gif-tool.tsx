"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop } from "@/components/kit/file-drop";
import { IntInput } from "@/components/kit/int-input";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { CHECKER } from "@/lib/image";
import { inlineWorker } from "@/lib/inline-worker";
import { cn } from "@/lib/utils";
import { BadImageError, framesFromImages, framesFromVideo, loadVideo, MAX_FRAMES, type VideoInfo } from "./frames";
import { type GifRequest, type GifResponse, gifWorker } from "./worker";

type Mode = "images" | "video";
const MODES = [{ value: "images", label: "사진 여러 장" }, { value: "video", label: "동영상" }] as const;
const WIDTHS = ["240", "320", "480", "640"].map((w) => ({ value: w, label: `너비 ${w}px` }));
const FPS = ["5", "10", "15", "20"].map((f) => ({ value: f, label: `${f}장` }));
const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

type Picture = { id: number; file: File; url: string };
let nextId = 1;

export function GifTool() {
  const [mode, setMode] = useState<Mode>("images");
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [video, setVideo] = useState<VideoInfo | null>(null);
  const [range, setRange] = useState({ start: "0", end: "3" });
  const [fps, setFps] = useState("10");
  const [delay, setDelay] = useState(500);
  const [width, setWidth] = useState("320");
  const [loop, setLoop] = useState(true);
  const [progress, setProgress] = useState<{ label: string; value: number } | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState("");

  function addPictures(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length < files.length) toast("이미지 파일만 넣을 수 있어요..", "warning");
    setPictures((list) => {
      const room = MAX_FRAMES - list.length;
      if (images.length > room) toast(`${MAX_FRAMES}장까지 넣을 수 있어요..`, "warning");
      return [...list, ...images.slice(0, Math.max(0, room)).map((file) => ({ id: nextId++, file, url: URL.createObjectURL(file) }))];
    });
  }
  function removePicture(id: number) {
    setPictures((list) => {
      const gone = list.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return list.filter((p) => p.id !== id);
    });
  }
  function movePicture(index: number, by: number) {
    setPictures((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });
  }

  async function pickVideo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("video/")) return toast("동영상 파일만 넣을 수 있어요..", "warning");
    if (file.size > MAX_VIDEO_BYTES) return toast("500MB 이하 동영상만 쓸 수 있어요..", "warning");
    const url = URL.createObjectURL(file);
    try {
      const info = await loadVideo(url);
      if (video) URL.revokeObjectURL(video.url);
      setVideo(info);
      setRange({ start: "0", end: String(Math.min(3, Math.floor(info.duration * 10) / 10)) });
    } catch {
      URL.revokeObjectURL(url);
      toast("이 브라우저에서 재생할 수 없는 동영상이에요..", "danger");
    }
  }

  const start = Number(range.start);
  const end = Number(range.end);
  const rangeError = !video ? "" : !(start >= 0 && start < video.duration) ? `시작은 0~${video.duration.toFixed(1)}초 사이로 적어 주세요` : !(end > start) ? "끝은 시작보다 뒤여야 해요.." : "";
  const canMake = !progress && (mode === "images" ? pictures.length > 0 : !!video && !rangeError);

  async function make() {
    if (!canMake) return;
    setError("");
    const w = Number(width);
    const rate = Number(fps);
    const onFrames = (done: number, total: number) => setProgress({ label: "프레임 모으는 중", value: done / total });
    try {
      setProgress({ label: "프레임 모으는 중", value: 0 });
      const collected = mode === "images"
        ? await framesFromImages(pictures.map((p) => p.file), w, onFrames)
        : await framesFromVideo(video!, start, Math.min(end, video!.duration), rate, w, onFrames);
      const frameDelay = mode === "images" ? Math.max(20, delay) : Math.round(1000 / rate);
      const out = await new Promise<Uint8Array>((resolve, reject) => {
        const worker = inlineWorker(gifWorker);
        worker.onmessage = ({ data }: MessageEvent<GifResponse>) => {
          if (data.type === "progress") return setProgress({ label: "GIF 만드는 중", value: data.done / data.total });
          worker.terminate();
          if (data.type === "done") resolve(data.bytes);
          else reject(new Error(data.message));
        };
        worker.postMessage({ ...collected, delay: frameDelay, repeat: loop ? 0 : -1 } satisfies GifRequest, collected.frames);
      });
      if (result) URL.revokeObjectURL(result.url);
      const blob = new Blob([out as BlobPart], { type: "image/gif" });
      setResult({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      if (e instanceof BadImageError) return setError(`${e.file.name} 을 읽지 못했어요.. 빼고 다시 해 주세요`);
      setError("GIF 를 만들지 못했어요.. 너비를 줄이거나 구간을 짧게 해 보세요");
    } finally {
      setProgress(null);
    }
  }

  return (
    <Columns>
      <Section title="재료" action={<Segmented options={MODES} value={mode} onChange={setMode} label="재료 종류" />}>
        {mode === "images" ? (
          <>
            {pictures.length > 0 && (
              <ol className="flex max-h-80 flex-col gap-inline overflow-y-auto">
                {pictures.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-inline rounded-md border p-tight text-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 고른 사진 미리보기 */}
                    <img src={p.url} alt="" className="size-10 rounded-md object-cover" />
                    <span className="min-w-0 flex-1 truncate">{i + 1}. {p.file.name}</span>
                    <Button size="icon-sm" variant="ghost" title="위로" aria-label="위로" disabled={i === 0} onClick={() => movePicture(i, -1)}><ArrowUp aria-hidden /></Button>
                    <Button size="icon-sm" variant="ghost" title="아래로" aria-label="아래로" disabled={i === pictures.length - 1} onClick={() => movePicture(i, 1)}><ArrowDown aria-hidden /></Button>
                    <RemoveButton label="빼기" onClick={() => removePicture(p.id)} />
                  </li>
                ))}
              </ol>
            )}
            <FileDrop accept="image/*" multiple onFiles={addPictures} className={pictures.length ? "min-h-20" : undefined}>사진 놓기 · 고르기(여러 장)</FileDrop>
            <Labeled label="한 장 보여 주는 시간(ms)"><IntInput aria-label="한 장 보여 주는 시간" min={20} max={10000} value={delay} onChange={setDelay} className="w-28" /></Labeled>
          </>
        ) : (
          <>
            {video ? (
              <>
                <div className="flex justify-center rounded-md border p-group">
                  <video src={video.url} controls muted className="max-h-72 max-w-full" />
                </div>
                <div className="flex flex-wrap items-center gap-inline">
                  <FileButton accept="video/*" label="다른 동영상" onFile={(f) => void pickVideo(f)} />
                  <span className="text-xs text-muted-foreground">길이 {video.duration.toFixed(1)}초</span>
                </div>
              </>
            ) : (
              <FileDrop accept="video/*" onFiles={(f) => void pickVideo(f[0])}>동영상 놓기 · 고르기</FileDrop>
            )}
            <div className="flex flex-wrap items-end gap-inline">
              <Labeled label="시작(초)"><Input inputMode="decimal" className="w-24 font-mono" value={range.start} onChange={(e) => setRange({ ...range, start: e.target.value })} /></Labeled>
              <Labeled label="끝(초)"><Input inputMode="decimal" className="w-24 font-mono" value={range.end} onChange={(e) => setRange({ ...range, end: e.target.value })} /></Labeled>
              <Labeled label="초당 장 수"><Pick aria-label="초당 장 수" className="w-24" options={FPS} value={fps} onChange={setFps} /></Labeled>
            </div>
            {rangeError && <Notice>{rangeError}</Notice>}
          </>
        )}

        <div className="flex flex-wrap items-center gap-inline">
          <Pick aria-label="너비" className="w-32" options={WIDTHS} value={width} onChange={setWidth} />
          <Check checked={loop} onChange={setLoop}>계속 반복</Check>
          <Button size="sm" disabled={!canMake} onClick={() => void make()}>{progress ? "만드는 중" : "GIF 만들기"}</Button>
        </div>
        {progress && (
          <div className="flex flex-col gap-tight">
            <span className="text-xs text-muted-foreground">{progress.label}… {Math.round(progress.value * 100)}%</span>
            <ProgressBar value={progress.value} label={progress.label} />
          </div>
        )}
        {error && <Notice variant="danger">{error}</Notice>}
      </Section>

      <Section title="결과" action={<Button size="sm" variant="outline" disabled={!result} onClick={() => result && download(result.blob, "comma.gif")}>저장</Button>}>
        {result && (
          <>
            <div className={cn("flex justify-center rounded-md border p-group", CHECKER)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 만든 GIF */}
              <img src={result.url} alt="만든 GIF" className="max-h-96 max-w-full" />
            </div>
            <span className="text-xs text-muted-foreground">파일 크기 {bytes(result.blob.size)}</span>
          </>
        )}
      </Section>
    </Columns>
  );
}
