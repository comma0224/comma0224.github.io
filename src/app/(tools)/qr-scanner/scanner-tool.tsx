"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { CopyRows } from "@/components/kit/copy-rows";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { inlineWorker } from "@/lib/inline-worker";
import { mediaError, stopStream } from "@/lib/media";
import { qrWorker, type ScanRequest, type ScanResponse } from "./worker";

type Mode = "image" | "camera";
const MODES = [{ value: "image", label: "이미지" }, { value: "camera", label: "카메라" }] as const;
const MAX_SIDE = { image: 2000, camera: 720 }; // 찾기 전에 줄이는 크기(속도)
const MAX_BYTES = 30 * 1024 * 1024;

// 이미지·영상 한 장 → 줄인 픽셀
function grab(source: CanvasImageSource, width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { pixels: ctx.getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height };
}

// Wi-Fi QR(WIFI:T:WPA;S:이름;P:비밀번호;;) — \ 로 감싼 ; , : 는 글자로
function parseWifi(text: string) {
  if (!/^WIFI:/i.test(text)) return null;
  const fields: Record<string, string> = {};
  for (const m of text.slice(5).matchAll(/([A-Z]):((?:\\.|[^;])*);/gi)) fields[m[1].toUpperCase()] = m[2].replace(/\\(.)/g, "$1");
  return fields.S === undefined ? null : fields;
}
const isWebUrl = (text: string) => /^https?:\/\/\S+$/i.test(text);

let seq = 0;

export function ScannerTool() {
  const [mode, setMode] = useState<Mode>("image");
  const [result, setResult] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const worker = useRef<Worker | null>(null);
  const waiting = useRef(false); // 카메라 한 장을 보내고 답을 기다리는 중

  function scan(req: Omit<ScanRequest, "id">, onDone: (r: ScanResponse) => void) {
    const w = (worker.current ??= inlineWorker(qrWorker));
    const id = ++seq;
    w.onmessage = (e: MessageEvent<ScanResponse>) => e.data.id === id && onDone(e.data);
    w.postMessage({ id, ...req } satisfies ScanRequest, [req.pixels.buffer]);
  }

  async function readImage(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("이미지 파일만 읽을 수 있어요..", "warning");
    if (file.size > MAX_BYTES) return toast("30MB 이하 이미지만 읽을 수 있어요..", "warning");
    let frame;
    try {
      const bitmap = await createImageBitmap(file);
      frame = grab(bitmap, bitmap.width, bitmap.height, MAX_SIDE.image);
      bitmap.close();
    } catch {
      return toast("이미지를 읽지 못했어요..", "danger");
    }
    setBusy(true);
    setNotFound(false);
    scan(frame, (r) => {
      setBusy(false);
      if (r.error) return toast("QR 읽기 도구를 받지 못했어요.. 인터넷 연결을 확인해 주세요", "danger");
      setResult(r.text);
      setNotFound(!r.text);
    });
  }

  usePastedFile("image/", (f) => {
    setMode("image");
    stopCamera();
    void readImage(f);
  });

  function stopCamera() {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }

  async function startCamera() {
    setCameraError("");
    setResult(null);
    setNotFound(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = s;
      setStream(s);
    } catch (e) {
      setCameraError(mediaError(e, "카메라"));
    }
  }

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  // 카메라가 켜진 동안 0.2초마다 한 장 — 답을 기다리는 중이면 건너뛴다
  const tick = useEffectEvent(() => {
    const v = video.current;
    if (!v?.videoWidth || waiting.current) return;
    waiting.current = true;
    scan(grab(v, v.videoWidth, v.videoHeight, MAX_SIDE.camera), (r) => {
      waiting.current = false;
      if (r.error) {
        stopCamera();
        return toast("QR 읽기 도구를 받지 못했어요.. 인터넷 연결을 확인해 주세요", "danger");
      }
      if (!r.text || !streamRef.current) return;
      setResult(r.text);
      stopCamera();
    });
  });

  useEffect(() => {
    if (!stream) return;
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [stream]);

  // 화면을 떠나면 카메라·Worker 를 끈다
  useEffect(() => () => {
    stopStream(streamRef.current);
    streamRef.current = null;
    worker.current?.terminate();
    worker.current = null;
    waiting.current = false;
  }, []);

  const wifi = result ? parseWifi(result) : null;

  return (
    <Columns>
      <Section title="읽기" action={<Segmented options={MODES} value={mode} label="읽는 방법" onChange={(m) => { setMode(m); if (m === "image") stopCamera(); }} />}>
        {mode === "image" ? (
          <FileDrop accept="image/*" onFiles={(f) => void readImage(f[0])}>{busy ? "찾고 있어요." : "QR 이미지 놓기 · 고르기 · 붙여 넣기"}</FileDrop>
        ) : (
          <>
            <div>
              {stream ? <Button size="sm" variant="outline" onClick={stopCamera}>카메라 끄기</Button> : <Button size="sm" onClick={() => void startCamera()}>카메라 켜기</Button>}
            </div>
            {cameraError && <Notice variant="danger">{cameraError}</Notice>}
            <div className={stream ? "overflow-hidden rounded-md border bg-black" : "hidden"}>
              <video ref={video} autoPlay muted playsInline aria-label="카메라 화면" className="mx-auto max-h-[60vh] w-full object-contain" />
            </div>
          </>
        )}
        {notFound && <Notice>QR 코드를 찾지 못했어요.. 코드가 크고 선명한 이미지로 다시 해 주세요</Notice>}
      </Section>

      <Section title="내용" action={result && <CopyButton text={result} />}>
        {result !== null && (
          <>
            <p className="rounded-md border p-group font-mono text-sm break-all whitespace-pre-wrap">{result}</p>
            {isWebUrl(result) && (
              <div className="flex flex-col gap-tight">
                <Button size="sm" variant="outline" className="self-start" nativeButton={false} render={<a href={result} target="_blank" rel="noopener noreferrer" />}>
                  <ExternalLink aria-hidden />주소 열기
                </Button>
                <span className="text-xs text-muted-foreground">처음 보는 주소면 열기 전에 꼭 확인해 주세요</span>
              </div>
            )}
            {wifi && <CopyRows rows={[["네트워크 이름", wifi.S], ["보안", wifi.T || "없음"], ["비밀번호", wifi.P ?? "없음"]]} />}
          </>
        )}
      </Section>
    </Columns>
  );
}
