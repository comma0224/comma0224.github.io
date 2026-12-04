// 눈에 안 보이거나 헷갈리는 글자 — 이름과 정리 방법 (remove: 지움, space: 일반 공백으로)
export const SPECIAL: Record<number, { name: string; fix: 'remove' | 'space' | 'keep' }> = {
  0x09: { name: '탭', fix: 'keep' },
  0x0a: { name: '줄바꿈 (LF)', fix: 'keep' },
  0x0d: { name: '줄 맨 앞으로 (CR)', fix: 'keep' },
  0x20: { name: '공백', fix: 'keep' },
  0xa0: { name: '줄바꿈 없는 공백 (NBSP)', fix: 'space' },
  0xad: { name: '보이지 않는 하이픈 (SHY)', fix: 'remove' },
  0x115f: { name: '한글 초성 채움', fix: 'remove' },
  0x1160: { name: '한글 중성 채움', fix: 'remove' },
  0x2000: { name: 'EN QUAD 공백', fix: 'space' },
  0x2001: { name: 'EM QUAD 공백', fix: 'space' },
  0x2002: { name: 'EN 공백', fix: 'space' },
  0x2003: { name: 'EM 공백', fix: 'space' },
  0x2004: { name: '1/3 EM 공백', fix: 'space' },
  0x2005: { name: '1/4 EM 공백', fix: 'space' },
  0x2006: { name: '1/6 EM 공백', fix: 'space' },
  0x2007: { name: '숫자 폭 공백', fix: 'space' },
  0x2008: { name: '구두점 폭 공백', fix: 'space' },
  0x2009: { name: '좁은 공백', fix: 'space' },
  0x200a: { name: '아주 좁은 공백', fix: 'space' },
  0x200b: { name: '폭 없는 공백 (ZWSP)', fix: 'remove' },
  0x200c: { name: '폭 없는 비결합자 (ZWNJ)', fix: 'remove' },
  0x200d: { name: '폭 없는 결합자 (ZWJ)', fix: 'keep' },
  0x200e: { name: '왼→오 방향 표시 (LRM)', fix: 'remove' },
  0x200f: { name: '오→왼 방향 표시 (RLM)', fix: 'remove' },
  0x2028: { name: '줄 구분자', fix: 'space' },
  0x2029: { name: '문단 구분자', fix: 'space' },
  0x202a: { name: '방향 지정 시작 (LRE)', fix: 'remove' },
  0x202b: { name: '방향 지정 시작 (RLE)', fix: 'remove' },
  0x202c: { name: '방향 지정 끝 (PDF)', fix: 'remove' },
  0x202d: { name: '방향 강제 (LRO)', fix: 'remove' },
  0x202e: { name: '방향 뒤집기 (RLO)', fix: 'remove' },
  0x202f: { name: '좁은 줄바꿈 없는 공백', fix: 'space' },
  0x205f: { name: '수식 공백', fix: 'space' },
  0x2060: { name: '단어 연결자 (WJ)', fix: 'remove' },
  0x2066: { name: '방향 격리 (LRI)', fix: 'remove' },
  0x2067: { name: '방향 격리 (RLI)', fix: 'remove' },
  0x2068: { name: '방향 격리 (FSI)', fix: 'remove' },
  0x2069: { name: '방향 격리 끝 (PDI)', fix: 'remove' },
  0x3000: { name: '전각 공백', fix: 'space' },
  0x3164: { name: '한글 채움 문자', fix: 'remove' },
  0xfeff: { name: 'BOM·폭 없는 줄바꿈 금지', fix: 'remove' },
  0xffa0: { name: '반각 한글 채움', fix: 'remove' },
};

// 보통 글자가 아닌 것 — 공백·줄바꿈은 빼고 셈
export const isHidden = (cp: number) => (cp in SPECIAL && SPECIAL[cp].fix !== 'keep') || (cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d) || (cp >= 0x7f && cp < 0xa0);

export function kindOf(cp: number) {
  if (cp in SPECIAL) return SPECIAL[cp].name;
  if (cp < 0x20 || (cp >= 0x7f && cp < 0xa0)) return '제어 문자';
  if (cp >= 0xac00 && cp <= 0xd7a3) return '한글 음절';
  if ((cp >= 0x1100 && cp <= 0x11ff) || (cp >= 0xa960 && cp <= 0xa97f) || (cp >= 0xd7b0 && cp <= 0xd7ff)) return '한글 낱자 (조합형)';
  if (cp >= 0x3131 && cp <= 0x318e) return '한글 자모';
  if (cp >= 0xfe00 && cp <= 0xfe0f) return '모양 선택자';
  if (cp >= 0x1f3fb && cp <= 0x1f3ff) return '피부색 선택자';
  if (cp < 0x80) return /[A-Za-z]/.test(String.fromCodePoint(cp)) ? '영문' : /\d/.test(String.fromCodePoint(cp)) ? '숫자' : '기호';
  if (/\p{Extended_Pictographic}/u.test(String.fromCodePoint(cp))) return '이모지';
  if (/\p{Script=Han}/u.test(String.fromCodePoint(cp))) return '한자';
  if (/\p{L}/u.test(String.fromCodePoint(cp))) return '문자';
  if (/\p{M}/u.test(String.fromCodePoint(cp))) return '결합 기호';
  return '기호';
}

/** 16진 대문자, 모자라면 앞을 0 으로 */
const hexPad = (n: number, width: number) => {
  const s = n.toString(16).toUpperCase();
  return s.length < width ? '0'.repeat(width - s.length) + s : s;
};
export const hex = (cp: number) => `U+${hexPad(cp, 4)}`;
export const utf8 = (ch: string) => [...new TextEncoder().encode(ch)].map((b) => hexPad(b, 2)).join(' ');

// 숨은 글자 정리 + 맥에서 온 자소 분리 한글(NFD)을 붙임(NFC)
export function cleanText(text: string) {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const cp = ch.codePointAt(0)!;
    const special = SPECIAL[cp];
    if (special?.fix === 'remove' || (!special && isHidden(cp))) continue;
    out += special?.fix === 'space' ? ' ' : ch;
  }
  return out;
}
