"use client";

import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type AudioHTMLAttributes, type Ref } from "react";
import { Range } from "@/components/range";
import { Button } from "@/components/ui/button";
import { clock } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

const EVENTS = ["play", "pause", "ended", "timeupdate", "seeked", "durationchange", "loadedmetadata", "volumechange", "emptied"];

/**
 * 소리 재생 줄(옛 사이트 모양 — 사용자 11-18) — 브라우저 기본 재생기 대신: 재생 · 시간 · 넘겨 듣기 · 소리 끄기.
 * className 은 바깥 줄에, 나머지 속성(src·autoPlay·preload 등)과 ref 는 <audio> 에. 폭이 좁으면 시간(15rem 아래) · 소리 버튼(10rem 아래) 순으로 숨는다
 */
export function AudioPlayer({ ref, className, ...props }: Omit<AudioHTMLAttributes<HTMLAudioElement>, "controls"> & { ref?: Ref<HTMLAudioElement> }) {
  const t = useT();
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);

  useImperativeHandle(ref, () => audio.current as HTMLAudioElement, []);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const sync = () => {
      setPlaying(!a.paused);
      setTime(a.currentTime);
      setDuration(Number.isFinite(a.duration) ? a.duration : 0);
      setMuted(a.muted || a.volume === 0);
    };
    // timeupdate 는 1초에 4번쯤이라 막대가 뚝뚝 움직인다 — 재생 중에는 화면 그릴 때마다 위치를 읽는다
    let frame = 0;
    const tick = () => {
      setTime(a.currentTime);
      frame = a.paused ? 0 : requestAnimationFrame(tick);
    };
    const startTick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    // 녹음한 webm 은 길이가 Infinity 로 나온다 — 끝으로 한 번 넘겨 길이를 알아낸 뒤 처음으로
    const findLength = () => {
      if (a.duration !== Infinity) return;
      a.addEventListener("timeupdate", () => (a.currentTime = 0), { once: true });
      a.currentTime = 1e101;
    };
    EVENTS.forEach((e) => a.addEventListener(e, sync));
    a.addEventListener("loadedmetadata", findLength);
    a.addEventListener("playing", startTick);
    return () => {
      cancelAnimationFrame(frame);
      EVENTS.forEach((e) => a.removeEventListener(e, sync));
      a.removeEventListener("loadedmetadata", findLength);
      a.removeEventListener("playing", startTick);
    };
  }, []);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  const toggleMute = () => {
    const a = audio.current;
    if (!a) return;
    if (a.volume === 0) a.volume = 1;
    a.muted = !muted;
  };

  return (
    <div className={cn("@container flex h-9 min-w-0 items-center gap-tight rounded-md border bg-background px-tight", className)}>
      <audio ref={audio} {...props} />
      <Button variant="ghost" size="icon-sm" title={t(playing ? "일시정지" : "재생")} aria-label={t(playing ? "일시정지" : "재생")} onClick={toggle}>
        {playing ? <Pause /> : <Play />}
      </Button>
      <span className="hidden shrink-0 font-mono text-xs text-muted-foreground tabular-nums @[15rem]:inline">
        {clock(time)} / {clock(duration)}
      </span>
      <Range
        size="sm"
        aria-label={t("재생 위치")}
        className="flex-1"
        min={0}
        max={duration || 1}
        step={0.01}
        value={Math.min(time, duration || 1)}
        disabled={!duration}
        onChange={(e) => {
          if (audio.current) audio.current.currentTime = Number(e.target.value);
        }}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        className="hidden @[10rem]:inline-flex"
        title={t(muted ? "소리 켜기" : "소리 끄기")}
        aria-label={t(muted ? "소리 켜기" : "소리 끄기")}
        aria-pressed={muted}
        onClick={toggleMute}
      >
        {muted ? <VolumeX /> : <Volume2 />}
      </Button>
    </div>
  );
}
