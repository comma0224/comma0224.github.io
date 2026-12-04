// 받아쓰기 Worker 본문 — lib/inline-worker 로 따로 돈다(바깥 이름을 쓰지 않는다).
// transformers.js 는 정적 내보내기가 Worker 파일로 묶지 못해 Worker 안에서 CDN 판을 불러온다(판을 고정)
import type { Model } from "./models";

export interface SttRequest { model: Model & { id: string }; language: string; audio: Float32Array; cuts: number[] }
export interface Segment { start: number; end: number; text: string }
export type SttResponse =
  | { type: "loading"; loaded: number; total: number }
  | { type: "progress"; done: number; total: number }
  | { type: "segment"; segment: Segment }
  | { type: "done" }
  | { type: "error"; message: string };

export function sttWorker() {
  const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
  const RATE = 16000;
  // 소리가 거의 없을 때 Whisper 가 자주 지어내는 문장 — 조각 전체가 이것뿐이면 버린다
  const HALLUCINATIONS = /^(시청해 ?주셔서 감사합니다|구독과 좋아요.*|감사합니다|MBC 뉴스.*|Thank you( for watching)?)[.!]?$/i;
  type Asr = ((audio: Float32Array, o: object) => Promise<{ text: string; chunks?: { timestamp: [number | null, number | null]; text: string }[] }>) & { dispose(): Promise<void> };
  const scope = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent) => void) | null };
  const post = (m: unknown) => scope.postMessage(m);
  let loaded: { id: string; asr: Asr } | null = null;

  const silent = (s: Float32Array) => {
    let sum = 0;
    for (let i = 0; i < s.length; i++) sum += s[i] * s[i];
    return Math.sqrt(sum / Math.max(1, s.length)) < 0.002;
  };

  async function load(model: SttRequest["model"]) {
    if (loaded?.id === model.id) return loaded.asr;
    let dtype = model.dtype;
    if (model.device === "webgpu") {
      const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu;
      const adapter = await gpu?.requestAdapter();
      if (!adapter) throw new Error("webgpu");
      if (!adapter.features.has("shader-f16")) dtype = model.dtypeNoF16 ?? dtype;
    }
    const lib = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LIB);
    const asr = (await lib.pipeline("automatic-speech-recognition", model.repo, {
      device: model.device,
      dtype,
      progress_callback: (info: { status: string; loaded: number; total: number }) => {
        if (info.status === "progress_total") post({ type: "loading", loaded: info.loaded, total: info.total });
      },
    })) as Asr;
    await loaded?.asr.dispose();
    loaded = { id: model.id, asr };
    return asr;
  }

  scope.onmessage = async ({ data }: MessageEvent<SttRequest>) => {
    try {
      const asr = await load(data.model);
      const total = data.cuts.length - 1;
      post({ type: "progress", done: 0, total });
      for (let i = 0; i < total; i++) {
        const piece = data.audio.subarray(data.cuts[i], data.cuts[i + 1]);
        if (!silent(piece)) {
          const offset = data.cuts[i] / RATE;
          const length = piece.length / RATE;
          const out = await asr(piece, { return_timestamps: true, task: "transcribe", ...(data.language !== "auto" && { language: data.language }) });
          const chunks = out.chunks?.length ? out.chunks : [{ timestamp: [0, length] as [number, number], text: out.text }];
          for (const { timestamp, text } of chunks) {
            const clean = text.trim();
            if (!clean || HALLUCINATIONS.test(clean)) continue;
            const start = offset + Math.min(timestamp[0] ?? 0, length);
            const end = offset + Math.min(timestamp[1] ?? length, length);
            post({ type: "segment", segment: { start, end: Math.max(start, end), text: clean } });
          }
        }
        post({ type: "progress", done: i + 1, total });
      }
      post({ type: "done" });
    } catch (e) {
      post({ type: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
}
