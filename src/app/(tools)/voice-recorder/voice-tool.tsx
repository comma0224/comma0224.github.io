"use client";

import { Circle, Download, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AudioPlayer } from "@/components/audio-player";
import { Notice } from "@/components/kit/notice";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { bytes, clock } from "@/lib/format";
import { mediaError, stopStream } from "@/lib/media";
import { extOf, recorderType } from "@/lib/recorder";

interface Take { id: number; name: string; url: string; blob: Blob; seconds: number }
let nextId = 1;

export function VoiceTool() {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState("");
  const [takes, setTakes] = useState<Take[]>([]);
  const stop = useRef<(() => void) | null>(null);
  const starting = useRef(false); // 권한을 묻는 동안 다시 눌러 녹음이 둘 켜지지 않게

  // 다른 화면으로 가면 녹음을 멈춘다 — 목록은 화면 상태에만 있어 돌아오면 비어 있다(저장하지 않음)
  useEffect(() => () => stop.current?.(), []);

  async function start() {
    if (starting.current || stop.current) return;
    starting.current = true;
    setError("");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      return setError(mediaError(e, "마이크"));
    } finally {
      starting.current = false;
    }
    const type = recorderType(["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"]);
    const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    const audio = new AudioContext();
    const analyser = audio.createAnalyser();
    analyser.fftSize = 512;
    audio.createMediaStreamSource(stream).connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    const begin = performance.now();
    let raf = 0;
    const tick = () => {
      analyser.getFloatTimeDomainData(data);
      setLevel(Math.min(1, Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length) * 4));
      setElapsed((performance.now() - begin) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || type || "audio/webm" });
      const id = nextId++;
      const seconds = (performance.now() - begin) / 1000;
      if (blob.size) setTakes((list) => [...list, { id, name: `녹음 ${id}`, url: URL.createObjectURL(blob), blob, seconds }]);
    };
    stop.current = () => {
      stop.current = null;
      cancelAnimationFrame(raf);
      if (recorder.state !== "inactive") recorder.stop();
      stopStream(stream);
      void audio.close();
      setRecording(false);
      setLevel(0);
    };
    recorder.start();
    setElapsed(0);
    setRecording(true);
  }

  function remove(take: Take) {
    URL.revokeObjectURL(take.url);
    setTakes(takes.filter((t) => t !== take));
  }

  return (
    <div className="flex flex-col gap-section">
      <Section title="녹음">
        <div className="flex flex-wrap items-center gap-group">
          {recording ? (
            <Button size="sm" variant="destructive" onClick={() => stop.current?.()}><Square aria-hidden />정지</Button>
          ) : (
            <Button size="sm" onClick={() => void start()}><Circle aria-hidden />녹음 시작</Button>
          )}
          <span className="font-mono text-lg font-semibold tabular-nums">{clock(recording ? elapsed : 0)}</span>
          <span className="h-2 min-w-32 flex-1 overflow-hidden rounded-md bg-muted @md:max-w-60" aria-hidden>
            <span className="block h-full bg-primary" style={{ width: `${Math.round(level * 100)}%` }} />
          </span>
          {recording && <span className="text-xs text-danger">● 녹음하고 있어요.</span>}
        </div>
        {error && <Notice variant="danger">{error}</Notice>}
      </Section>

      {takes.length > 0 && (
        <Section title={`녹음 목록 ${takes.length}개`}>
          <ol className="flex flex-col gap-inline">
            {takes.map((t) => (
              <li key={t.id} className="flex flex-col gap-inline rounded-md border p-inline">
                <div className="flex flex-wrap items-center gap-inline">
                  <Input aria-label="녹음 이름" className="h-8 min-w-0 flex-1 @md:w-48 @md:flex-none" value={t.name} onChange={(e) => setTakes(takes.map((x) => (x === t ? { ...x, name: e.target.value } : x)))} />
                  <span className="text-xs text-muted-foreground tabular-nums">{clock(t.seconds)} · {bytes(t.blob.size)}</span>
                  <span className="ml-auto flex gap-tight">
                    <Button size="sm" variant="outline" onClick={() => download(t.blob, `${t.name.trim() || "recording"}.${extOf(t.blob.type)}`)}><Download aria-hidden />저장</Button>
                    <RemoveButton label="지우기" onClick={() => remove(t)} />
                  </span>
                </div>
                <AudioPlayer src={t.url} className="w-full" />
              </li>
            ))}
          </ol>
        </Section>
      )}
    </div>
  );
}
