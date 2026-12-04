// 한글 자모 — 음절을 두벌식 자판 글쇠 단위로 나누고(ㅘ→ㅗㅏ, ㄺ→ㄹㄱ), 자모 줄이 음절로 묶이는지 확인 (낱말 맞히기·타자 연습)

const INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const MEDIALS = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const FINALS = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];

const VOWEL_PAIRS: Record<string, string> = { "ㅘ": "ㅗㅏ", "ㅙ": "ㅗㅐ", "ㅚ": "ㅗㅣ", "ㅝ": "ㅜㅓ", "ㅞ": "ㅜㅔ", "ㅟ": "ㅜㅣ", "ㅢ": "ㅡㅣ" };
const FINAL_PAIRS: Record<string, string> = {
  "ㄳ": "ㄱㅅ", "ㄵ": "ㄴㅈ", "ㄶ": "ㄴㅎ", "ㄺ": "ㄹㄱ", "ㄻ": "ㄹㅁ", "ㄼ": "ㄹㅂ", "ㄽ": "ㄹㅅ", "ㄾ": "ㄹㅌ", "ㄿ": "ㄹㅍ", "ㅀ": "ㄹㅎ", "ㅄ": "ㅂㅅ",
};
const pairOf = (table: Record<string, string>, a: string, b: string) => Object.keys(table).find((k) => table[k] === a + b);

const isVowel = (j: string) => "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ".includes(j);

export function toJamo(word: string) {
  return [...word].flatMap((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return [ch];
    const final = FINALS[code % 28];
    const medial = MEDIALS[Math.floor((code % 588) / 28)];
    return [INITIALS[Math.floor(code / 588)], ...(VOWEL_PAIRS[medial] ?? medial), ...(FINAL_PAIRS[final] ?? final)];
  });
}

// 자모 줄 → 음절 글자. 음절로 묶이지 않으면 null (받침/다음 초성은 되는 쪽을 찾아 봄)
export function compose(jamo: string[]): string | null {
  const syllable = (i: string, m: string, f: string) => String.fromCharCode(0xac00 + INITIALS.indexOf(i) * 588 + MEDIALS.indexOf(m) * 28 + FINALS.indexOf(f));
  function parse(at: number): string | null {
    if (at === jamo.length) return "";
    const initial = jamo[at];
    if (!INITIALS.includes(initial) || !isVowel(jamo[at + 1] ?? "")) return null;
    const vowels = [{ m: jamo[at + 1], next: at + 2 }];
    const pair = pairOf(VOWEL_PAIRS, jamo[at + 1], jamo[at + 2] ?? "");
    if (pair) vowels.unshift({ m: pair, next: at + 3 });
    for (const { m, next } of vowels) {
      const finals = [{ f: "", next }];
      if (FINALS.includes(jamo[next] ?? "-")) finals.unshift({ f: jamo[next], next: next + 1 });
      const fp = pairOf(FINAL_PAIRS, jamo[next] ?? "", jamo[next + 1] ?? "");
      if (fp) finals.unshift({ f: fp, next: next + 2 });
      for (const { f, next: after } of finals) {
        const rest = parse(after);
        if (rest !== null) return syllable(initial, m, f) + rest;
      }
    }
    return null;
  }
  return parse(0);
}

// 자모 줄을 두벌식 자판처럼 차례로 조합 — 음절이 안 되는 자모는 낱자로 남김 (한영 타자 변환·모스 부호)
// 예: ["ㅇ","ㅏ","ㄴ","ㄴ","ㅕ","ㅇ"] → "안녕", "ㄱㄱ" → "ㄱㄱ"
export function assemble(chars: string[]) {
  let out = "";
  let cho = "";
  let jung = "";
  let jong = "";
  const flush = () => {
    if (cho && jung) out += String.fromCharCode(0xac00 + INITIALS.indexOf(cho) * 588 + MEDIALS.indexOf(jung) * 28 + FINALS.indexOf(jong));
    else out += cho + jung + jong;
    cho = jung = jong = "";
  };
  for (const c of chars) {
    if (isVowel(c) || MEDIALS.includes(c)) {
      const pair = jung && !jong ? pairOf(VOWEL_PAIRS, jung, c) : undefined;
      if (pair) jung = pair;
      else if (cho && !jung) jung = c;
      else if (jong) {
        // 받침이 다음 음절 초성으로 넘어감 (겹받침은 뒤 자음만)
        const split = FINAL_PAIRS[jong];
        const next = split ? split[1] : jong;
        jong = split ? split[0] : "";
        flush();
        cho = next;
        jung = c;
      } else {
        flush();
        jung = c;
      }
    } else if (INITIALS.includes(c) || FINALS.includes(c)) {
      const pair = jong ? pairOf(FINAL_PAIRS, jong, c) : undefined;
      if (pair && cho) jong = pair;
      else if (cho && jung && !jong && FINALS.includes(c)) jong = c;
      else {
        flush();
        if (INITIALS.includes(c)) cho = c;
        else out += c;
      }
    } else {
      flush();
      out += c;
    }
  }
  flush();
  return out;
}

// 초성만 — "초성 퀴즈" → "ㅊㅅ ㅋㅈ" (한글 음절이 아니면 그대로)
export function toChosung(text: string) {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0) - 0xac00;
    return code < 0 || code > 11171 ? ch : INITIALS[Math.floor(code / 588)];
  }).join("");
}
