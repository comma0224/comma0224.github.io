// MediaRecorder 녹음·녹화 공통 — 형식 고르기·확장자(녹음기·화면 녹화)

/** 브라우저가 지원하는 첫 형식(없으면 '' → 브라우저 기본값) */
export const recorderType = (candidates: string[]) => candidates.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";

export function extOf(mime: string) {
  if (mime.includes("mp4")) return mime.startsWith("video") ? "mp4" : "m4a";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}
