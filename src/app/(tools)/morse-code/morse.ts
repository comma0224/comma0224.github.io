import { assemble, toJamo } from '@/lib/hangul';

const LATIN: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
  ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
};

// 한글 모스 부호 (자모 단위)
const KOREAN: Record<string, string> = {
  ㄱ: '.-..', ㄴ: '..-.', ㄷ: '-...', ㄹ: '...-', ㅁ: '--', ㅂ: '.--', ㅅ: '--.', ㅇ: '-.-', ㅈ: '.--.', ㅊ: '-.-.', ㅋ: '-..-', ㅌ: '--..', ㅍ: '---', ㅎ: '.---',
  ㅏ: '.', ㅑ: '..', ㅓ: '-', ㅕ: '...', ㅗ: '.-', ㅛ: '-.', ㅜ: '....', ㅠ: '.-.', ㅡ: '-..', ㅣ: '..-', ㅐ: '--.-', ㅔ: '-.--',
};
// 된소리·ㅒ·ㅖ 는 두 자모로 나눠 보냄
const SPLIT: Record<string, string> = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㅒ: 'ㅑㅣ', ㅖ: 'ㅕㅣ' };
const DOUBLE: Record<string, string> = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' };

const reverse = (table: Record<string, string>) => Object.fromEntries(Object.entries(table).map(([k, v]) => [v, k]));
const FROM_LATIN = reverse(LATIN);
const FROM_KOREAN = reverse(KOREAN);

// 글자 → 모스. 글자 사이는 공백, 단어 사이는 ' / '. 바꿀 수 없는 글자는 null 로 알려 줌
export function encode(text: string) {
  const unknown = new Set<string>();
  const words = text.trim().split(/\s+/).filter(Boolean).map((word) =>
    [...word]
      .flatMap((ch) => (/[가-힣ㄱ-ㅣ]/.test(ch) ? toJamo(ch).flatMap((j) => [...(SPLIT[j] ?? j)]) : [ch]))
      .map((ch) => {
        const code = KOREAN[ch] ?? LATIN[ch.toUpperCase()];
        if (!code) unknown.add(ch);
        return code;
      })
      .filter(Boolean)
      .join(' '),
  );
  return { output: words.filter(Boolean).join(' / '), unknown: [...unknown] };
}

export type Alphabet = 'latin' | 'korean';

// 모스 → 글자. · • 는 점, – — _ 는 선으로 봄
export function decode(text: string, alphabet: Alphabet) {
  const table = alphabet === 'latin' ? FROM_LATIN : FROM_KOREAN;
  const unknown = new Set<string>();
  const words = text
    .replace(/[·•∙]/g, '.')
    .replace(/[–—_−]/g, '-')
    .trim()
    .split(/\s*[/|]\s*|\s{3,}/)
    .filter(Boolean)
    .map((word) => {
      const letters = word.split(/\s+/).map((code) => {
        const ch = table[code];
        if (!ch) unknown.add(code);
        return ch ?? '';
      });
      if (alphabet === 'latin') return letters.join('');
      // 같은 자음 두 번은 된소리로 묶고 음절로 조합
      const jamo: string[] = [];
      for (const j of letters.filter(Boolean)) {
        if (jamo.at(-1) === j && DOUBLE[j]) jamo[jamo.length - 1] = DOUBLE[j];
        else if (j === 'ㅣ' && (jamo.at(-1) === 'ㅑ' || jamo.at(-1) === 'ㅕ')) jamo[jamo.length - 1] = jamo.at(-1) === 'ㅑ' ? 'ㅒ' : 'ㅖ';
        else jamo.push(j);
      }
      return assemble(jamo);
    });
  return { output: words.join(' '), unknown: [...unknown] };
}

// 소리 내기용 — [켜짐 여부, 길이(단위)] 목록. 점 1, 선 3, 부호 사이 1, 글자 사이 3, 단어 사이 7
export function toTimeline(morse: string) {
  const out: [boolean, number][] = [];
  for (const word of morse.split(' / ')) {
    if (out.length) out.push([false, 7]);
    word.split(' ').forEach((letter, i) => {
      if (i) out.push([false, 3]);
      [...letter].forEach((s, j) => {
        if (j) out.push([false, 1]);
        out.push([true, s === '-' ? 3 : 1]);
      });
    });
  }
  return out;
}
