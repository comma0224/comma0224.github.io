// 받아쓰기 모델 — Hugging Face onnx-community 의 Whisper. 처음 한 번 내려받고 브라우저 캐시에 둔다

type Dtype = Record<"encoder_model" | "decoder_model_merged", string>;
export interface Model {
  name: string;
  size: string;
  repo: string;
  device: "wasm" | "webgpu";
  dtype: Dtype;
  /** 그래픽 카드가 16비트 계산(shader-f16)을 못 하면 */
  dtypeNoF16?: Dtype;
}

const q8: Dtype = { encoder_model: "q8", decoder_model_merged: "q8" };

export const MODELS = {
  base: { name: "빠름", size: "약 80MB", repo: "onnx-community/whisper-base", device: "wasm", dtype: q8 },
  small: { name: "보통", size: "약 250MB", repo: "onnx-community/whisper-small", device: "wasm", dtype: q8 },
  turbo: {
    name: "정확", size: "약 560MB", repo: "onnx-community/whisper-large-v3-turbo", device: "webgpu",
    dtype: { encoder_model: "q4f16", decoder_model_merged: "q4f16" }, dtypeNoF16: { encoder_model: "q4", decoder_model_merged: "q4" },
  },
} satisfies Record<string, Model>;
export type ModelId = keyof typeof MODELS;

export const LANGUAGES = [
  { value: "korean", label: "한국어" }, { value: "english", label: "영어" }, { value: "japanese", label: "일본어" },
  { value: "chinese", label: "중국어" }, { value: "auto", label: "자동 감지" },
];

/** 이 브라우저가 WebGPU 를 쓸 수 있는지(정확 모델) */
export async function hasWebGpu() {
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
  try {
    return !!(await gpu?.requestAdapter());
  } catch {
    return false;
  }
}
