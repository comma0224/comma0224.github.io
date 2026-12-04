// GIF 프레임 모으기 — 사진 여러 장 또는 동영상 구간 (모두 같은 크기 RGBA)

export const MAX_FRAMES = 300;

function context(width: number, height: number) {
  const canvas = new OffscreenCanvas(width, height);
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

// 사진: 첫 사진 비율로 크기를 정하고, 다른 비율은 흰 바탕 가운데에 맞춰 넣음
// 한 장씩 풀고 바로 닫음 — 한꺼번에 풀면 큰 사진 수백 장이 메모리에 함께 올라감
export class BadImageError extends Error {
  constructor(public file: File) {
    super(file.name);
  }
}

async function decode(file: File) {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new BadImageError(file);
  }
}

export async function framesFromImages(files: File[], width: number, onProgress: (done: number, total: number) => void) {
  let height = 0;
  let ctx: OffscreenCanvasRenderingContext2D | null = null;
  const frames: ArrayBuffer[] = [];
  for (const file of files) {
    const bitmap = await decode(file);
    if (!ctx) {
      height = Math.max(1, Math.round((width * bitmap.height) / bitmap.width));
      ctx = context(width, height);
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / bitmap.width, height / bitmap.height);
    const w = bitmap.width * scale;
    const h = bitmap.height * scale;
    ctx.drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
    bitmap.close();
    frames.push(ctx.getImageData(0, 0, width, height).data.buffer);
    onProgress(frames.length, files.length);
  }
  return { width, height, frames };
}

export interface VideoInfo {
  url: string;
  duration: number;
  width: number;
  height: number;
}

export function loadVideo(url: string): Promise<VideoInfo> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => resolve({ url, duration: video.duration, width: video.videoWidth, height: video.videoHeight });
    video.onerror = () => reject(new Error("video"));
    video.src = url;
  });
}

// 동영상: start~end 를 fps 로 찾아가며(seek) 한 장씩 그림
export async function framesFromVideo(info: VideoInfo, start: number, end: number, fps: number, width: number, onProgress: (done: number, total: number) => void) {
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  video.src = info.url;
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error("video"));
  });
  const height = Math.max(1, Math.round((width * info.height) / info.width));
  const ctx = context(width, height);
  const total = Math.min(MAX_FRAMES, Math.max(1, Math.floor((end - start) * fps)));
  const frames: ArrayBuffer[] = [];
  for (let i = 0; i < total; i++) {
    const t = Math.min(start + i / fps, info.duration - 0.001);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.currentTime = t;
    });
    ctx.drawImage(video, 0, 0, width, height);
    frames.push(ctx.getImageData(0, 0, width, height).data.buffer);
    onProgress(i + 1, total);
  }
  video.removeAttribute("src");
  video.load();
  return { width, height, frames };
}
