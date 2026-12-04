// GIF 만들기 Worker 본문 — 프레임(RGBA)마다 256색 팔레트를 만들어 이어 붙인다.
// lib/inline-worker 로 따로 돌아 바깥 이름을 쓰지 않는다. gifenc 는 CDN 판(판 고정, MIT)
export interface GifRequest {
  width: number;
  height: number;
  frames: ArrayBuffer[]; // RGBA, width × height × 4
  delay: number; // ms
  repeat: number; // 0 = 계속, -1 = 한 번
}
export type GifResponse = { type: "progress"; done: number; total: number } | { type: "done"; bytes: Uint8Array } | { type: "error"; message: string };

export function gifWorker() {
  const LIB = "https://cdn.jsdelivr.net/npm/gifenc@1.0.3/+esm";
  interface Encoder { writeFrame(i: Uint8Array, w: number, h: number, o: object): void; finish(): void; bytes(): Uint8Array }
  interface Gifenc { GIFEncoder(): Encoder; quantize(rgba: Uint8ClampedArray, n: number): number[][]; applyPalette(rgba: Uint8ClampedArray, p: number[][]): Uint8Array }
  const scope = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<GifRequest>) => void) | null };
  scope.onmessage = async ({ data }) => {
    try {
      const lib = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LIB)) as Gifenc;
      const gif = lib.GIFEncoder();
      data.frames.forEach((buffer, i) => {
        const rgba = new Uint8ClampedArray(buffer);
        const palette = lib.quantize(rgba, 256);
        gif.writeFrame(lib.applyPalette(rgba, palette), data.width, data.height, { palette, delay: data.delay, repeat: data.repeat });
        scope.postMessage({ type: "progress", done: i + 1, total: data.frames.length } satisfies GifResponse);
      });
      gif.finish();
      const bytes = gif.bytes();
      scope.postMessage({ type: "done", bytes } satisfies GifResponse, [bytes.buffer]);
    } catch (e) {
      scope.postMessage({ type: "error", message: e instanceof Error ? e.message : String(e) } satisfies GifResponse);
    }
  };
}
