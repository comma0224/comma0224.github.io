// 목록 ↔ 한 줄(SQL IN·JSON 배열·쉼표 목록)

export type Quote = '' | "'" | '"';
export type Wrap = '' | '()' | '[]';

export interface Format {
  quote: Quote;
  sep: string;
  wrap: Wrap;
}

export const PRESETS: { label: string; format: Format }[] = [
  { label: 'SQL IN', format: { quote: "'", sep: ', ', wrap: '()' } },
  { label: 'JSON 배열', format: { quote: '"', sep: ', ', wrap: '[]' } },
  { label: '쉼표 목록', format: { quote: '', sep: ', ', wrap: '' } },
];

export const QUOTES: { value: Quote; label: string }[] = [
  { value: '', label: '따옴표 없음' },
  { value: "'", label: "작은따옴표 'a'" },
  { value: '"', label: '큰따옴표 "a"' },
];

export const SEPS = [
  { value: ', ', label: '쉼표+공백 a, b' },
  { value: ',', label: '쉼표 a,b' },
  { value: '\t', label: '탭' },
  { value: ' ', label: '공백' },
  { value: '|', label: '세로줄 a|b' },
];

export const WRAPS: { value: Wrap; label: string }[] = [
  { value: '', label: '감싸지 않음' },
  { value: '()', label: '괄호 ( )' },
  { value: '[]', label: '대괄호 [ ]' },
];

export interface Clean {
  trim: boolean;
  noEmpty: boolean;
  unique: boolean;
}

export function tidy(items: string[], { trim, noEmpty, unique }: Clean) {
  let list = trim ? items.map((s) => s.trim()) : items;
  if (noEmpty) list = list.filter((s) => s.trim());
  return unique ? [...new Set(list)] : list;
}

// 따옴표 안의 같은 따옴표는 두 번(SQL)·역슬래시(JSON) 로 이스케이프
function quoteItem(s: string, q: Quote) {
  if (!q) return s;
  return q + (q === "'" ? s.replaceAll("'", "''") : s.replaceAll('\\', '\\\\').replaceAll('"', '\\"')) + q;
}

export function join(input: string, f: Format, clean: Clean) {
  const body = tidy(input.split(/\r?\n/), clean).map((s) => quoteItem(s, f.quote)).join(f.sep);
  return f.wrap ? f.wrap[0] + body + f.wrap[1] : body;
}

// 감싼 괄호를 벗기고 쉼표·탭·세미콜론·세로줄(없으면 공백)으로 나눈 뒤 따옴표를 벗김
export function split(input: string, clean: Clean) {
  const text = input.trim().replace(/^[([{]([\s\S]*)[)\]}]$/, '$1');
  const sep = /[,\t;|]/.test(text) ? /\s*[,\t;|]\s*/ : /\s+/;
  const items = text.split(sep).map((s) => {
    const m = /^(['"`])([\s\S]*)\1$/.exec(s.trim());
    return m ? m[2] : s;
  });
  return tidy(items, clean).join('\n');
}
