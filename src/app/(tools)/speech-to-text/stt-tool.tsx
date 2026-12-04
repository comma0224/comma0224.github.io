"use client";

import { Download, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/kit/copy-button";
import { FileDrop } from "@/components/kit/file-drop";
import { Pick } from "@/components/kit/pick";
import { ProgressBar } from "@/components/progress";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { bytes, clock } from "@/lib/format";
import { localValue, readFields } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { download } from "@/lib/download";
import { toSrt, toText } from "./audio";
import { clearFile, getJob, getServerJob, isBusy, type Job, openFile, start, stop, subscribe } from "./job";
import { hasWebGpu, LANGUAGES, MODELS, type ModelId } from "./models";

const MAX_BYTES = 2 * 1024 ** 3; // 파일 전체를 메모리에 올려 소리를 푼다 — 너무 크면 탭이 멈춤
const IDS = Object.keys(MODELS) as ModelId[];
const DEFAULT = { model: "small" as ModelId, language: "korean" };
const store = localValue("speech-to-text:settings", DEFAULT, readFields(DEFAULT, { model: (v) => v in MODELS, language: (v) => LANGUAGES.some((l) => l.value === v) }));

function status(job: Job) {
  const { load, progress } = job;
  if (job.phase === "decoding") return "파일을 읽고 있어요";
  if (job.phase === "loading") return load.total ? `모델 내려받는 중 ${bytes(load.loaded)} / ${bytes(load.total)}` : "모델 준비 중";
  if (job.phase === "running") {
    const left = progress.done ? ((progress.at - progress.startedAt) / progress.done) * (progress.total - progress.done) : 0;
    return `받아쓰는 중 ${progress.done} / ${progress.total} 조각${left > 0 ? ` · 약 ${Math.max(1, Math.round(left / 60000))}분 남음` : ""}`;
  }
  if (job.phase === "done") return "다 받아썼어요";
  if (job.phase === "stopped") return "멈췄어요";
  return "";
}

export function SttTool() {
  const job = useSyncExternalStore(subscribe, getJob, getServerJob);
  const settings = store.use();
  const [gpu, setGpu] = useState<boolean | null>(null);
  const [time, setTime] = useState(0);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => void hasWebGpu().then(setGpu), []);

  // 고른 모델이 '정확'인데 WebGPU 가 없으면 '보통'으로
  const model: ModelId = settings.model === "turbo" && gpu === false ? "small" : settings.model;
  const busy = isBusy(job.phase);
  const { segments, file } = job;
  const base = file?.name.replace(/\.[^.]+$/, "") || "transcript";
  const value = job.phase === "loading" ? (job.load.total ? job.load.loaded / job.load.total : 0) : job.progress.total ? job.progress.done / job.progress.total : 0;
  const current = segments.findLastIndex((s) => s.start <= time);

  function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_BYTES) return toast(`2GB 이하 파일만 쓸 수 있어요.. (이 파일 ${bytes(f.size)})`, "warning");
    void openFile(f);
  }
  function seek(sec: number) {
    if (!player.current) return;
    player.current.currentTime = sec;
    player.current.play().catch(() => {});
  }

  return (
    <div className="flex flex-col gap-section">
      <Section title="녹음 파일">
        {file ? (
          <div className="flex flex-col gap-inline rounded-md border p-group">
            <div className="flex items-center gap-inline">
              <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
              {file.seconds > 0 && <span className="font-mono text-xs text-muted-foreground tabular-nums">{clock(file.seconds)}</span>}
              <RemoveButton label="파일 빼기" onClick={clearFile} />
            </div>
            <audio ref={player} src={file.url} controls className="w-full" onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} />
          </div>
        ) : <FileDrop accept="audio/*,video/*" onFiles={([f]) => pick(f)}>소리·영상 파일 놓기 · 고르기</FileDrop>}
      </Section>
      <Section title="받아쓰기">
        <div className="flex flex-wrap items-center gap-inline">
          {IDS.map((id) => (
            <Button key={id} size="sm" variant="outline" aria-pressed={model === id} disabled={busy || (id === "turbo" && !gpu)} onClick={() => store.set({ ...settings, model: id })}
              className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
              {MODELS[id].name} · {MODELS[id].size}
            </Button>
          ))}
          <Pick aria-label="언어" value={settings.language} options={LANGUAGES} disabled={busy} onChange={(language) => store.set({ ...settings, language })} className="w-32" />
        </div>
        <div className="flex flex-wrap items-center gap-inline">
          {busy && job.phase !== "decoding" ? <Button variant="outline" onClick={stop}><Square />멈추기</Button> : (
            <Button disabled={!file || busy || job.phase === "empty" || (job.phase === "error" && !file.seconds)} onClick={() => start(model, settings.language)}>
              <Mic />{segments.length ? "다시 받아쓰기" : "받아쓰기"}
            </Button>
          )}
          <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite">{status(job)}</span>
        </div>
        {(job.phase === "loading" || job.phase === "running") && <ProgressBar value={value} label="받아쓰기 진행" />}
        {job.error && <p className="text-sm text-danger">{job.error}</p>}
      </Section>
      {segments.length > 0 && (
        <Section
          title="받아쓴 글"
          action={
            <div className="flex gap-tight">
              <CopyButton text={toText(segments, false)} />
              <Button size="sm" variant="outline" onClick={() => download(toText(segments, true), `${base}.txt`)}><Download />TXT</Button>
              <Button size="sm" variant="outline" onClick={() => download(new Blob([toSrt(segments)], { type: "application/x-subrip" }), `${base}.srt`)}><Download />SRT</Button>
            </div>
          }
        >
          <ol className="max-h-[32rem] overflow-y-auto rounded-md border">
            {segments.map((s, i) => (
              <li key={i} className={cn("flex gap-inline border-b px-group py-inline last:border-b-0", i === current && "bg-primary-soft")}>
                <button type="button" className="shrink-0 font-mono text-xs leading-5 text-primary-text tabular-nums hover:underline" onClick={() => seek(s.start)}>{clock(s.start)}</button>
                <span className="text-sm leading-5">{s.text}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
    </div>
  );
}
