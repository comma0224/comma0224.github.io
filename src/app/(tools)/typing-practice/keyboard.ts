// 자판 배치 — 영문 QWERTY + 두벌식 표준. 글쇠는 영문 소문자(특수 글쇠는 이름)로 구분한다

export type Finger = "pinky" | "ring" | "middle" | "index" | "thumb";

interface KeyDef {
  id: string;      // "q", "1", "space", "shift-l" …
  base: string;    // 영문 표시
  shifted?: string; // Shift 표시 (영문)
  ko?: string;     // 두벌식 표시
  koShifted?: string;
  finger: Finger;
  width?: number;  // 기본 1
}

const k = (id: string, finger: Finger, extra: Partial<KeyDef> = {}): KeyDef => ({ id, base: id, finger, ...extra });

export const ROWS: KeyDef[][] = [
  [
    k("`", "pinky", { shifted: "~" }), k("1", "pinky", { shifted: "!" }), k("2", "ring", { shifted: "@" }), k("3", "middle", { shifted: "#" }),
    k("4", "index", { shifted: "$" }), k("5", "index", { shifted: "%" }), k("6", "index", { shifted: "^" }), k("7", "index", { shifted: "&" }),
    k("8", "middle", { shifted: "*" }), k("9", "ring", { shifted: "(" }), k("0", "pinky", { shifted: ")" }), k("-", "pinky", { shifted: "_" }),
    k("=", "pinky", { shifted: "+" }), k("backspace", "pinky", { base: "⌫", width: 2 }),
  ],
  [
    k("tab", "pinky", { base: "Tab", width: 1.5 }),
    k("q", "pinky", { ko: "ㅂ", koShifted: "ㅃ" }), k("w", "ring", { ko: "ㅈ", koShifted: "ㅉ" }), k("e", "middle", { ko: "ㄷ", koShifted: "ㄸ" }),
    k("r", "index", { ko: "ㄱ", koShifted: "ㄲ" }), k("t", "index", { ko: "ㅅ", koShifted: "ㅆ" }), k("y", "index", { ko: "ㅛ" }),
    k("u", "index", { ko: "ㅕ" }), k("i", "middle", { ko: "ㅑ" }), k("o", "ring", { ko: "ㅐ", koShifted: "ㅒ" }), k("p", "pinky", { ko: "ㅔ", koShifted: "ㅖ" }),
    k("[", "pinky", { shifted: "{" }), k("]", "pinky", { shifted: "}" }), k("\\", "pinky", { shifted: "|", width: 1.5 }),
  ],
  [
    k("caps", "pinky", { base: "Caps", width: 1.75 }),
    k("a", "pinky", { ko: "ㅁ" }), k("s", "ring", { ko: "ㄴ" }), k("d", "middle", { ko: "ㅇ" }), k("f", "index", { ko: "ㄹ" }),
    k("g", "index", { ko: "ㅎ" }), k("h", "index", { ko: "ㅗ" }), k("j", "index", { ko: "ㅓ" }), k("k", "middle", { ko: "ㅏ" }),
    k("l", "ring", { ko: "ㅣ" }), k(";", "pinky", { shifted: ":" }), k("'", "pinky", { shifted: '"" }), k("enter", "pinky", { base: "Enter', width: 2.25 }),
  ],
  [
    k("shift-l", "pinky", { base: "Shift", width: 2.25 }),
    k("z", "pinky", { ko: "ㅋ" }), k("x", "ring", { ko: "ㅌ" }), k("c", "middle", { ko: "ㅊ" }), k("v", "index", { ko: "ㅍ" }),
    k("b", "index", { ko: "ㅠ" }), k("n", "index", { ko: "ㅜ" }), k("m", "index", { ko: "ㅡ" }), k(",", "middle", { shifted: "<" }),
    k(".", "ring", { shifted: ">" }), k("/", "pinky", { shifted: "?" }), k("shift-r", "pinky", { base: "Shift", width: 2.75 }),
  ],
  [k("space", "thumb", { base: "", width: 6 })],
];

// 왼손 글쇠 — 오른손 글쇠를 Shift 와 칠 때는 왼쪽 Shift, 반대도 마찬가지
const LEFT = new Set(["`", "1", "2", "3", "4", "5", "tab", "q", "w", "e", "r", "t", "caps", "a", "s", "d", "f", "g", "shift-l", "z", "x", "c", "v", "b"]);
export const HOME_KEYS = new Set(["f", "j"]); // 돌기 글쇠

// 글자 하나 → 누를 글쇠 + Shift. 한글은 자모 하나(ㄱ, ㅏ …), 영문 대문자·기호도 찾는다
const LOOKUP = new Map<string, { id: string; shift: boolean }>();
for (const row of ROWS) for (const key of row) {
  if (key.id.length === 1) {
    LOOKUP.set(key.id, { id: key.id, shift: false });
    if (/[a-z]/.test(key.id)) LOOKUP.set(key.id.toUpperCase(), { id: key.id, shift: true });
  }
  if (key.shifted) LOOKUP.set(key.shifted, { id: key.id, shift: true });
  if (key.ko) LOOKUP.set(key.ko, { id: key.id, shift: false });
  if (key.koShifted) LOOKUP.set(key.koShifted, { id: key.id, shift: true });
}
LOOKUP.set(" ", { id: "space", shift: false });
LOOKUP.set("\n", { id: "enter", shift: false });

export function keyFor(ch: string): { id: string; shift: string | null } | null {
  const hit = LOOKUP.get(ch);
  if (!hit) return null;
  return { id: hit.id, shift: hit.shift ? (LEFT.has(hit.id) ? "shift-r" : "shift-l") : null };
}

// 물리 글쇠(KeyboardEvent.code) → 글쇠 id — 한/영 입력 상태와 상관없이 같은 글쇠 (자리 연습)
const CODE_NAMES: Record<string, string> = {
  Backquote: "`", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\", Semicolon: ";", Quote: "'",
  Comma: ",", Period: ".", Slash: "/", Space: "space", Enter: "enter", Backspace: "backspace", Tab: "tab", CapsLock: "caps",
};
export function idOfCode(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(code)) return code.slice(5);
  return CODE_NAMES[code] ?? null;
}

// 자리 연습 단계 — 글쇠 id 목록 (전체 단계의 한글은 Shift 겹자음·모음도)
interface Stage {
  name: string;
  ko: string;
  en: string;
}
export const STAGES: Stage[] = [
  { name: "기본자리", ko: "asdfjkl", en: "asdfjkl;" },
  { name: "윗자리", ko: "qweruiop", en: "qweruiop" },
  { name: "아랫자리", ko: "zxcvm", en: "zxcvm,./" },
  { name: "가운데", ko: "tyghbn", en: "tyghbn" },
  { name: "숫자", ko: "1234567890", en: "1234567890" },
  { name: "전체", ko: "qwertyuiopasdfghjklzxcvbnmQWERTOP", en: "qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM,." },
];

// 단계 글쇠 → 보여 줄 글자 (한글은 자모, 대문자는 Shift 칸)
export function labelOf(ch: string, lang: "ko" | "en") {
  const id = ch.toLowerCase();
  const shift = ch !== id;
  for (const row of ROWS) for (const key of row) {
    if (key.id !== id) continue;
    if (lang === "ko" && key.ko) return shift ? key.koShifted ?? key.ko : key.ko;
    return shift ? key.shifted ?? ch : key.base;
  }
  return ch;
}
