import { num, pad2 } from "@/lib/format";
import { toJamo } from "@/lib/hangul";


export type Lang = "ko" | "en";
export type Mode = "keys" | "words" | "short" | "long";
export type Misses = Record<string, number>;

export const LANGS: { key: Lang; label: string }[] = [
  { key: "ko", label: "한글" },
  { key: "en", label: "영문" },
];
export const MODES: { key: Mode; label: string }[] = [
  { key: "keys", label: "자리 연습" },
  { key: "words", label: "낱말 연습" },
  { key: "short", label: "짧은 글" },
  { key: "long", label: "긴 글" },
];


export const perMinute = (keys: number, ms: number) => (ms > 0 ? Math.round((keys / ms) * 60_000) : 0);
export const formatSpeed = (n: number) => `${num(n)}타`;
export function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
}

// 타수 — 바르게 친 글자의 글쇠 수 (한글은 자모 단위, 겹모음 ㅘ 는 2타)
export function correctKeys(input: string, target: string) {
  let n = 0;
  for (let i = 0; i < Math.min(input.length, target.length); i++) if (input[i] === target[i]) n += toJamo(target[i]).length;
  return n;
}

export function countCorrect(input: string, target: string) {
  let n = 0;
  for (let i = 0; i < Math.min(input.length, target.length); i++) if (input[i] === target[i]) n++;
  return n;
}

// 틀린 글자 → 틀린 글쇠(한글은 처음 어긋난 자모)를 misses 에 더한다. 띄어쓰기는 빼고 센다
export function addMisses(misses: Misses, input: string, target: string): Misses {
  const out = { ...misses };
  for (let i = 0; i < target.length; i++) {
    if (input[i] === target[i] || target[i] === " ") continue;
    const want = toJamo(target[i]);
    const got = input[i] === undefined ? [] : toJamo(input[i]);
    const k = want.findIndex((j, n) => j !== got[n]);
    const label = want[k < 0 ? 0 : k];
    out[label] = (out[label] ?? 0) + 1;
  }
  return out;
}

export const topMisses = (misses: Misses, n = 6) => Object.entries(misses).sort((a, b) => b[1] - a[1]).slice(0, n);

// 다음에 칠 글자(한글은 자모) — 앞에 틀린 글자가 있으면 "backspace", 다 쳤으면 "end"
export function nextLabel(target: string, input: string, composing: boolean): string {
  const committed = composing ? input.slice(0, -1) : input;
  if (committed.length > target.length) return "backspace";
  for (let i = 0; i < committed.length; i++) if (committed[i] !== target[i]) return "backspace";
  const rest = toJamo(target.slice(committed.length));
  const partial = composing && input ? toJamo(input[input.length - 1]) : [];
  if (partial.some((j, k) => rest[k] !== j)) return "backspace";
  return rest[partial.length] ?? "end";
}
