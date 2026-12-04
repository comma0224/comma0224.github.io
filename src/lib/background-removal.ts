// 사진 배경 지우기(배경 지우기·증명사진이 같이 쓴다) — transformers.js 모델이 브라우저 안에서 돈다(사진은 밖으로 나가지 않음).
// 정적 내보내기가 Worker 파일로 묶지 못해 lib/inline-worker + CDN 판(판 고정). 모델은 Hugging Face 에서 처음 한 번 받아 브라우저 캐시
import { inlineWorker } from "@/lib/inline-worker";

// 상업적으로 써도 되는 라이선스만
export const MODELS = {
  // MODNet(Apache-2.0) — 사람 전용, 가볍다
  portrait: { name: "인물", size: "약 26MB", repo: "Xenova/modnet", input: "input", output: "output", sigmoid: false, gpu: false },
  // BiRefNet lite(MIT) — 사물·동물 모두, 그래픽 카드(WebGPU)가 있으면 빠르다
  general: { name: "모든 사물", size: "약 115~225MB", repo: "onnx-community/BiRefNet_lite-ONNX", input: "input_image", output: "output_image", sigmoid: true, gpu: true },
} as const;
export type ModelId = keyof typeof MODELS;
type Spec = (typeof MODELS)[ModelId] & { id: ModelId };

interface RemoveRequest { model: Spec; image: Blob }
export type RemoveResponse =
  | { type: "loading"; loaded: number; total: number }
  | { type: "running" }
  | { type: "done"; mask: Uint8ClampedArray; width: number; height: number }
  | { type: "error"; message: string };

// Worker 본문 — 사진 → 알파 마스크(원본 크기, 0~255). 바깥 이름을 쓰지 않는다
function removeWorker() {
  const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
  type Tensor = { squeeze(i: number): Tensor; sigmoid(): Tensor; mul(n: number): Tensor; to(t: string): Tensor };
  type Model = ((input: object) => Promise<Record<string, Tensor>>) & { dispose(): Promise<void> };
  const scope = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<RemoveRequest>) => void) | null };
  const post = (m: RemoveResponse, t: Transferable[] = []) => scope.postMessage(m, t);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- CDN 에서 받는 라이브러리라 형식이 없다
  let lib: any = null;
  let loaded: { id: string; model: Model; processor: (img: unknown) => Promise<{ pixel_values: unknown }> } | null = null;

  async function hasF16Gpu() {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu;
    const adapter = await gpu?.requestAdapter().catch(() => null);
    return !!adapter?.features.has("shader-f16");
  }

  async function load(spec: Spec) {
    if (loaded?.id === spec.id) return loaded;
    lib ??= await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LIB);
    const progress_callback = (info: { status: string; loaded: number; total: number }) => {
      if (info.status === "progress_total") post({ type: "loading", loaded: info.loaded, total: info.total });
    };
    const gpu = spec.gpu && (await hasF16Gpu()); // 사물 모델은 WebGPU(16비트)면 fp16, 아니면 WASM fp32
    const model = (await lib.AutoModel.from_pretrained(spec.repo, { dtype: gpu ? "fp16" : "fp32", device: gpu ? "webgpu" : "wasm", progress_callback })) as Model;
    const processor = await lib.AutoProcessor.from_pretrained(spec.repo, {});
    await loaded?.model.dispose();
    loaded = { id: spec.id, model, processor };
    return loaded;
  }

  scope.onmessage = async ({ data }) => {
    try {
      const { model, processor } = await load(data.model);
      post({ type: "running" });
      const image = await lib.RawImage.fromBlob(data.image);
      const { pixel_values } = await processor(image);
      const outputs = await model({ [data.model.input]: pixel_values });
      let matte = outputs[data.model.output].squeeze(0); // [1, 1, H, W] → [1, H, W]
      if (data.model.sigmoid) matte = matte.sigmoid();
      const mask = await lib.RawImage.fromTensor(matte.mul(255).to("uint8")).resize(image.width, image.height);
      const alpha = new Uint8ClampedArray(mask.data);
      post({ type: "done", mask: alpha, width: image.width, height: image.height }, [alpha.buffer]);
    } catch (e) {
      post({ type: "error", message: e instanceof Error ? e.message : String(e) });
    }
  };
}

// 모델을 받은 Worker 는 화면을 오가도 남겨 둔다(다시 받지 않게)
let worker: Worker | null = null;

export function removeBackground(model: ModelId, image: Blob, onMessage: (data: RemoveResponse) => void) {
  worker ??= inlineWorker(removeWorker);
  worker.onmessage = ({ data }: MessageEvent<RemoveResponse>) => {
    if (data.type === "error") stopRemoval();
    onMessage(data);
  };
  worker.postMessage({ model: { ...MODELS[model], id: model }, image } satisfies RemoveRequest);
}

/** 멈추기 — 받는 중·처리 중인 Worker 를 끝낸다(끝까지 받은 파일은 브라우저 캐시에 남는다) */
export function stopRemoval() {
  worker?.terminate();
  worker = null;
}

/** 원본 + 마스크 → 배경이 투명한 캔버스 */
export async function cutOut(file: Blob, alpha: Uint8ClampedArray) {
  const bitmap = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = bitmap.width;
  c.height = bitmap.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pixels = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < alpha.length; i++) pixels.data[i * 4 + 3] = alpha[i];
  ctx.putImageData(pixels, 0, 0);
  return c;
}
