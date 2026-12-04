// 받아쓰기 작업 — 모듈에 두고 useSyncExternalStore 로 구독(다른 도구에 갔다 와도 계속 받아쓴다)
import { inlineWorker } from "@/lib/inline-worker";
import { cutPoints, decodeAudio, RATE } from "./audio";
import { MODELS, type ModelId } from "./models";
import { type Segment, type SttRequest, type SttResponse, sttWorker } from "./worker";

export type Phase = "empty" | "decoding" | "ready" | "loading" | "running" | "done" | "stopped" | "error";
export interface Job {
  phase: Phase;
  file: { name: string; url: string; seconds: number } | null;
  load: { loaded: number; total: number };
  progress: { done: number; total: number; startedAt: number; at: number };
  segments: Segment[];
  error: string;
}

const EMPTY: Job = { phase: "empty", file: null, load: { loaded: 0, total: 0 }, progress: { done: 0, total: 0, startedAt: 0, at: 0 }, segments: [], error: "" };
let job = EMPTY;
let samples: Float32Array | null = null;
let worker: Worker | null = null;
const subs = new Set<() => void>();

function set(patch: Partial<Job>) {
  job = { ...job, ...patch };
  subs.forEach((f) => f());
}
export const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const getJob = () => job;
export const getServerJob = () => EMPTY;
export const isBusy = (p: Phase) => p === "decoding" || p === "loading" || p === "running";

function endWorker() {
  worker?.terminate();
  worker = null;
}

export async function openFile(file: File) {
  endWorker();
  if (job.file) URL.revokeObjectURL(job.file.url);
  samples = null;
  const url = URL.createObjectURL(file);
  set({ ...EMPTY, phase: "decoding", file: { name: file.name, url, seconds: 0 } });
  try {
    const decoded = await decodeAudio(file);
    if (job.file?.url !== url) return; // 그사이 다른 파일을 고름
    samples = decoded;
    set({ phase: "ready", file: { ...job.file, seconds: decoded.length / RATE } });
  } catch {
    if (job.file?.url === url) set({ phase: "error", error: "이 파일의 소리를 읽지 못했어요.. MP3·M4A·WAV·WEBM·MP4 같은 형식으로 바꿔 보세요" });
  }
}

export function start(model: ModelId, language: string) {
  if (!samples || isBusy(job.phase)) return;
  set({ phase: "loading", segments: [], error: "", load: { loaded: 0, total: 0 }, progress: { ...EMPTY.progress } });
  // 같은 Worker 를 다시 쓰면 내려받은 모델이 메모리에 남아 있어 바로 시작한다
  worker ??= inlineWorker(sttWorker);
  worker.onmessage = ({ data }: MessageEvent<SttResponse>) => {
    if (data.type === "loading") set({ load: { loaded: data.loaded, total: data.total } });
    else if (data.type === "progress") {
      const now = Date.now();
      set({ phase: "running", progress: { done: data.done, total: data.total, startedAt: data.done ? job.progress.startedAt : now, at: now } });
    } else if (data.type === "segment") set({ segments: [...job.segments, data.segment] });
    else if (data.type === "done") set({ phase: "done" });
    else {
      endWorker();
      set({
        phase: "error",
        error: data.message === "webgpu" ? "이 브라우저는 그래픽 가속(WebGPU)을 쓸 수 없어요.. 보통·빠름 모델을 골라 주세요" : "받아쓰지 못했어요.. 메모리가 모자라면 더 작은 모델로 다시 해 보세요",
      });
    }
  };
  worker.postMessage({ model: { ...MODELS[model], id: model }, language, audio: samples, cuts: cutPoints(samples) } satisfies SttRequest);
}

/** 멈추면 Worker 를 끝낸다 — 거기까지 받아쓴 글은 남긴다 */
export function stop() {
  if (!isBusy(job.phase)) return;
  endWorker();
  set({ phase: "stopped" });
}

export function clearFile() {
  endWorker();
  if (job.file) URL.revokeObjectURL(job.file.url);
  samples = null;
  set(EMPTY);
}
