import { type RefObject, useEffect } from "react";

// 카메라·마이크 — 권한·장치 오류를 사람이 읽는 문장으로(장치 테스트·소음 측정 등이 같이 쓴다)

export function mediaError(e: unknown, what: "마이크" | "카메라") {
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return `${what} 권한이 막혀 있어요.. 주소창 왼쪽 자물쇠에서 허용해 주세요`;
  if (name === "NotFoundError" || name === "OverconstrainedError") return `${what}를 찾지 못했어요..`;
  if (name === "NotReadableError") return `다른 프로그램이 ${what}를 쓰고 있어요.. 그 프로그램을 끄고 다시 해 주세요`;
  return `${what}를 켜지 못했어요..`;
}

export async function listDevices(kind: MediaDeviceKind) {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === kind && d.deviceId);
}

export const stopStream = (stream: MediaStream | null) => stream?.getTracks().forEach((t) => t.stop());

/** 화면을 떠나면 끄고, 돌아오면(효과가 다시 돌면) 꺼진 상태로 — 켠 스트림은 ref 에, 화면 상태는 setStream */
export function useStreamOnReturn(streamRef: RefObject<MediaStream | null>, setStream: (s: MediaStream | null) => void) {
  useEffect(() => {
    const id = setTimeout(() => {
      if (streamRef.current?.getTracks().every((t) => t.readyState === "ended")) {
        streamRef.current = null;
        setStream(null);
      }
    });
    return () => {
      clearTimeout(id);
      stopStream(streamRef.current);
    };
  }, [streamRef, setStream]);
}
