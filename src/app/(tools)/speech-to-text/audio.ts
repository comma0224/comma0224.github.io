// 받아쓰기용 소리 준비 — 16kHz 모노로 풀기, 30초 이하 조각으로 나누기, 결과 글 형식

import { clock, pad2 } from '@/lib/format';
import type { Segment } from './worker';

const pad3 = (n: number) => (n < 10 ? `00${n}` : n < 100 ? `0${n}` : String(n));

export const RATE = 16000;
const MAX_PIECE = 30 * RATE; // Whisper 한 번에 듣는 길이
const SEARCH = 10 * RATE; // 조각 끝 10초 안에서 가장 조용한 곳을 자름
const FRAME = RATE / 10; // 0.1초 단위로 소리 크기를 잼

// 파일(소리·영상) → 16kHz 모노. 브라우저가 못 푸는 형식(AMR 등)은 실패
export async function decodeAudio(file: File) {
  const buffer = await file.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, RATE);
  const audio = await ctx.decodeAudioData(buffer); // ctx 표본율(16kHz)로 바꿔서 풀어 줌
  if (audio.numberOfChannels === 1) return audio.getChannelData(0);
  const mono = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const data = audio.getChannelData(c);
    for (let i = 0; i < data.length; i++) mono[i] += data[i] / audio.numberOfChannels;
  }
  return mono;
}

function rms(samples: Float32Array, from: number, to: number) {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, to - from));
}

// 조각 경계(표본 위치) — 말 중간에서 잘리지 않게 끝 10초 안의 가장 조용한 0.1초에서 자름
export function cutPoints(samples: Float32Array) {
  const cuts = [0];
  let start = 0;
  while (samples.length - start > MAX_PIECE) {
    let best = start + MAX_PIECE;
    let quiet = Infinity;
    for (let at = start + MAX_PIECE - SEARCH; at + FRAME <= start + MAX_PIECE; at += FRAME) {
      const level = rms(samples, at, at + FRAME);
      if (level < quiet) {
        quiet = level;
        best = at + FRAME / 2;
      }
    }
    cuts.push(best);
    start = best;
  }
  cuts.push(samples.length);
  return cuts;
}



// 초 → '00:01:05,300' (SRT)
function srtTime(seconds: number) {
  const ms = Math.round(seconds * 1000);
  return `${pad2(Math.floor(ms / 3600000))}:${pad2(Math.floor(ms / 60000) % 60)}:${pad2(Math.floor(ms / 1000) % 60)},${pad3(ms % 1000)}`;
}

export function toSrt(segments: Segment[]) {
  return segments.map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.end)}\n${s.text}\n`).join('\n');
}

export function toText(segments: Segment[], withTime: boolean) {
  return segments.map((s) => (withTime ? `[${clock(s.start)}] ${s.text}` : s.text)).join('\n');
}
