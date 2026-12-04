// QR 찾기 Worker 본문 — 큰 사진은 오래 걸려 따로 돈다(lib/inline-worker, 바깥 이름을 쓰지 않는다). jsQR 은 CDN 판(판 고정)
export interface ScanRequest { id: number; pixels: Uint8ClampedArray<ArrayBuffer>; width: number; height: number }
export interface ScanResponse { id: number; text: string | null; error?: boolean }

export function qrWorker() {
  const LIB = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm";
  type JsQR = (d: Uint8ClampedArray, w: number, h: number, o: object) => { data: string } | null;
  const scope = self as unknown as { postMessage(m: unknown): void; onmessage: ((e: MessageEvent) => void) | null };
  let lib: Promise<JsQR> | null = null;
  scope.onmessage = async (e: MessageEvent<ScanRequest>) => {
    const { id, pixels, width, height } = e.data;
    try {
      lib ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LIB).then((m) => m.default as JsQR);
      // 밝은 바탕에 어두운 코드가 대부분 — 반전된 코드도 한 번 더 찾아 본다
      const code = (await lib)(pixels, width, height, { inversionAttempts: "attemptBoth" });
      scope.postMessage({ id, text: code ? code.data : null } satisfies ScanResponse);
    } catch {
      lib = null;
      scope.postMessage({ id, text: null, error: true } satisfies ScanResponse);
    }
  };
}
