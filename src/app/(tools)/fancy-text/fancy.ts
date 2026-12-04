// 유니코드 수학 글자 — 대문자 A 위치와 숫자 0 위치. 빈 자리(예약된 글자)는 따로 정해진 글자로
export interface Style {
  name: string;
  upper?: number;
  digit?: number;
  holes?: Record<string, string>;
  map?: (ch: string) => string;
  /** 글자 순서까지 바꾸는 변환 — 글 전체를 받음 */
  whole?: (text: string) => string;
}

// 글자 단위(이모지·결합 문자 포함)로 나눔
const graphemes = (text: string) => Array.from(new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text), (g) => g.segment);
// 줄마다 거꾸로 — 줄 순서는 그대로
const reverseLines = (text: string, map: (ch: string) => string = (ch) => ch) =>
  text.split('\n').map((line) => graphemes(line).reverse().map(map).join('')).join('\n');

// 위아래로 뒤집은 모양의 글자 (없는 글자는 그대로)
const FLIP_FROM = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?\'"()[]{}<>&_;'];
const FLIP_TO = [...'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ꓭƆꓷƎℲ⅁HIſꓘ⅂WNOԀΌꓤS⊥∩ΛMX⅄Z0ƖᄅƐㄣϛ9ㄥ86˙\'¡¿,„)(][}{><⅋‾؛'];
const FLIP: Record<string, string> = Object.fromEntries(FLIP_FROM.map((ch, i) => [ch, FLIP_TO[i]]));


export const STYLES: Style[] = [
  { name: '굵게', upper: 0x1d400, digit: 0x1d7ce },
  { name: '기울임', upper: 0x1d434, holes: { h: 'ℎ' } },
  { name: '굵은 기울임', upper: 0x1d468 },
  { name: '필기체', upper: 0x1d49c, holes: { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' } },
  { name: '굵은 필기체', upper: 0x1d4d0 },
  { name: '고딕 (프락투어)', upper: 0x1d504, holes: { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' } },
  { name: '겹선', upper: 0x1d538, digit: 0x1d7d8, holes: { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' } },
  { name: '굵은 고딕체', upper: 0x1d5d4, digit: 0x1d7ec },
  { name: '고정폭', upper: 0x1d670, digit: 0x1d7f6 },
  {
    name: '동그라미',
    map: (ch) =>
      /[A-Z]/.test(ch) ? String.fromCodePoint(0x24b6 + ch.charCodeAt(0) - 65)
        : /[a-z]/.test(ch) ? String.fromCodePoint(0x24d0 + ch.charCodeAt(0) - 97)
          : ch === '0' ? '⓪' : /[1-9]/.test(ch) ? String.fromCodePoint(0x2460 + Number(ch) - 1) : ch,
  },
  { name: '전각', map: (ch) => (ch === ' ' ? '　' : /[!-~]/.test(ch) ? String.fromCodePoint(ch.charCodeAt(0) + 0xfee0) : ch) },
  { name: '작은 대문자', map: (ch) => (/[a-z]/i.test(ch) ? 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'[ch.toLowerCase().charCodeAt(0) - 97] : ch) },
  { name: '취소선', map: (ch) => (/\s/.test(ch) ? ch : ch + '̶') },
  { name: '밑줄', map: (ch) => (/\s/.test(ch) ? ch : ch + '̲') },
  { name: '거꾸로', whole: (text) => reverseLines(text) },
  { name: '위아래 뒤집기', whole: (text) => reverseLines(text, (ch) => FLIP[ch] ?? ch) },
];

export function convert(text: string, s: Style) {
  if (s.whole) return s.whole(text);
  return [...text].map((ch) => {
    if (s.map) return s.map(ch);
    if (s.holes?.[ch]) return s.holes[ch];
    if (s.upper && /[A-Z]/.test(ch)) return String.fromCodePoint(s.upper + ch.charCodeAt(0) - 65);
    if (s.upper && /[a-z]/.test(ch)) return String.fromCodePoint(s.upper + 26 + ch.charCodeAt(0) - 97);
    if (s.digit && /[0-9]/.test(ch)) return String.fromCodePoint(s.digit + Number(ch));
    return ch;
  }).join('');
}
