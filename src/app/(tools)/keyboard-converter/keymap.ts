import { assemble, toJamo } from "@/lib/hangul";

// 두벌식 자판 — 영문 글쇠 ↔ 한글 자모 (Shift 는 대문자)
const KEYS: Record<string, string> = {
  q: "ㅂ", w: "ㅈ", e: "ㄷ", r: "ㄱ", t: "ㅅ", y: "ㅛ", u: "ㅕ", i: "ㅑ", o: "ㅐ", p: "ㅔ",
  a: "ㅁ", s: "ㄴ", d: "ㅇ", f: "ㄹ", g: "ㅎ", h: "ㅗ", j: "ㅓ", k: "ㅏ", l: "ㅣ",
  z: "ㅋ", x: "ㅌ", c: "ㅊ", v: "ㅍ", b: "ㅠ", n: "ㅜ", m: "ㅡ",
  Q: "ㅃ", W: "ㅉ", E: "ㄸ", R: "ㄲ", T: "ㅆ", O: "ㅒ", P: "ㅖ",
};
const JAMO_TO_KEY = Object.fromEntries(Object.entries(KEYS).map(([k, j]) => [j, k]));

// 영문으로 친 글 → 한글 (Caps Lock 으로 친 대문자도 Shift 글쇠가 아니면 소문자로 봄)
export function engToKor(text: string) {
  return assemble([...text].map((c) => KEYS[c] ?? KEYS[c.toLowerCase()] ?? c));
}

// 한글 → 그 한글을 칠 때 누르는 영문 글쇠
export function korToEng(text: string) {
  return toJamo(text).map((j) => JAMO_TO_KEY[j] ?? j).join("");
}
