"use client";

import { Circle, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/form";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes, clock } from "@/lib/format";
import { stopStream } from "@/lib/media";
import { extOf, recorderType } from "@/lib/recorder";

interface Video { url: string; blob: Blob; seconds: number }
const FPS = [{ value: "30", label: "30fps" }, { value: "60", label: "60fps" }] as const;

export function ScreenTool() {
  const [supported, setSupported] = useState(true);
  const [sound, setSound] = useState(true);
  const [fps, setFps] = useState<"30" | "60">("60");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [video, setVideo] = useState<Video | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const starting = useRef(false); // 화면을 고르는 동안 다시 눌러 녹화가 둘 켜지지 않게

  useEffect(() => {
    const id = setTimeout(() => setSupported(!!navigator.mediaDevices?.getDisplayMedia && typeof MediaRecorder !== "undefined"));
    return () => {
      clearTimeout(id);
      stop.current?.();
    };
  }, []);

  async function start() {
    if (starting.current || stop.current) return;
    starting.current = true;
    setError("");
    const rate = Number(fps);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: rate, max: rate } }, audio: sound });
    } catch (e) {
      if (e instanceof DOMException && e.name === "NotAllowedError") return; // 고르는 창에서 취소
      return setError("화면 녹화를 시작하지 못했어요..");
    } finally {
      starting.current = false;
    }
    const type = recorderType(["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]);
    // 60fps 는 기본 비트레이트면 빠른 움직임이 뭉개져 넉넉히 준다
    const recorder = new MediaRecorder(stream, { ...(type && { mimeType: type }), ...(rate > 30 && { videoBitsPerSecond: 12_000_000 }) });
    const chunks: Blob[] = [];
    const begin = performance.now();
    const timer = setInterval(() => setElapsed((performance.now() - begin) / 1000), 250);

    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || type || "video/webm" });
      if (!blob.size) return;
      const seconds = (performance.now() - begin) / 1000;
      setVideo((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { url: URL.createObjectURL(blob), blob, seconds };
      });
    };
    stop.current = () => {
      stop.current = null;
      clearInterval(timer);
      if (recorder.state !== "inactive") recorder.stop();
      stopStream(stream);
      setRecording(false);
    };
    stream.getVideoTracks()[0].addEventListener("ended", () => stop.current?.()); // 브라우저의 '공유 중지'로 끝낼 때
    recorder.start(1000);
    setElapsed(0);
    setRecording(true);
  }

  return (
    <div className="flex flex-col gap-section">
      <Section title="녹화">
        {supported ? (
          <>
            <div className="flex flex-wrap items-center gap-group">
              {recording ? (
                <Button size="sm" variant="destructive" onClick={() => stop.current?.()}><Square aria-hidden />정지</Button>
              ) : (
                <Button size="sm" onClick={() => void start()}><Circle aria-hidden />녹화 시작</Button>
              )}
              <span className="font-mono text-lg font-semibold tabular-nums">{clock(recording ? elapsed : 0)}</span>
              {recording ? (
                <span className="text-xs text-danger">● 녹화하고 있어요.</span>
              ) : (
                <>
                  <Segmented options={FPS} value={fps} onChange={setFps} label="초당 프레임" />
                  <Check checked={sound} onChange={setSound}>소리 포함</Check>
                </>
              )}
            </div>
            {error && <Notice variant="danger">{error}</Notice>}
          </>
        ) : (
          <Notice>이 브라우저는 화면 녹화를 지원하지 않아요.. 컴퓨터의 크롬·엣지·파이어폭스·사파리에서 열어 주세요</Notice>
        )}
      </Section>
      {video && (
        <Section title="결과" action={<Button size="sm" onClick={() => download(video.blob, `screen-recording.${extOf(video.blob.type)}`)}>저장</Button>}>
          <video controls src={video.url} className="max-h-[70vh] w-full rounded-md border" />
          <p className="text-xs text-muted-foreground">{clock(video.seconds)} · {bytes(video.blob.size)} · {extOf(video.blob.type).toUpperCase()}</p>
        </Section>
      )}
    </div>
  );
}
