"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/form";
import { InfoList } from "@/components/kit/info-list";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { num } from "@/lib/format";
import { listDevices, mediaError, stopStream, useStreamOnReturn } from "@/lib/media";
import { cn } from "@/lib/utils";
import { DevicePick } from "./device-pick";

export function CameraTest() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [mirror, setMirror] = useState(true);
  const [size, setSize] = useState<[number, number] | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  useStreamOnReturn(streamRef, setStream);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  async function start(id = deviceId) {
    setError("");
    stopStream(streamRef.current);
    try {
      // 되는 만큼 큰 해상도로
      const s = await navigator.mediaDevices.getUserMedia({ video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: 3840 }, height: { ideal: 2160 } } });
      streamRef.current = s;
      setStream(s);
      setDevices(await listDevices("videoinput"));
      setDeviceId(s.getVideoTracks()[0]?.getSettings().deviceId ?? id);
    } catch (e) {
      setError(mediaError(e, "카메라"));
      setStream(null);
    }
  }

  function stop() {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
    setSize(null);
  }

  function snapshot() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d")!;
    if (mirror) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return toast("사진을 만들지 못했어요..", "danger");
      download(blob, "camera.png");
    }, "image/png");
  }

  const settings = stream?.getVideoTracks()[0]?.getSettings();

  return (
    <>
      <div className="flex flex-wrap items-center gap-inline">
        {stream ? <Button size="sm" variant="outline" onClick={stop}>끄기</Button> : <Button size="sm" onClick={() => void start()}>카메라 켜기</Button>}
        <DevicePick what="카메라" devices={devices} value={deviceId} onChange={(id) => { setDeviceId(id); void start(id); }} />
        {stream && (
          <>
            <Check checked={mirror} onChange={setMirror}>좌우 반전</Check>
            <Button size="sm" variant="outline" className="ml-auto" disabled={!size} onClick={snapshot}>사진 저장</Button>
          </>
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className={stream ? "overflow-hidden rounded-md border bg-black" : "hidden"}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label="카메라 화면"
          className={cn("mx-auto max-h-[60vh] w-full object-contain", mirror && "-scale-x-100")}
          onLoadedMetadata={(e) => setSize([e.currentTarget.videoWidth, e.currentTarget.videoHeight])}
          onResize={(e) => setSize([e.currentTarget.videoWidth, e.currentTarget.videoHeight])}
        />
      </div>
      {stream && (
        <InfoList
          items={[
            ["장치", stream.getVideoTracks()[0]?.label || "-"],
            ["해상도", size ? `${num(size[0])} × ${num(size[1])}` : "-"],
            ["초당 프레임", settings?.frameRate ? `${Math.round(settings.frameRate)}fps` : "-"],
          ]}
        />
      )}
    </>
  );
}
