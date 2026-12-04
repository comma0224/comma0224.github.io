import { pad2 } from '@/lib/format';
// 값 표시·입력 해석 — 숫자 형식, 날짜(엑셀 일련번호: 1899-12-30 부터 며칠), 입력 글자를 숫자·날짜·참/거짓으로
import type { NumFmt, Value } from './model';

const EPOCH = Date.UTC(1899, 11, 30);
const DAY = 86_400_000;

export const dateToSerial = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);
export const todaySerial = () => {
  const n = new Date();
  return dateToSerial(n.getFullYear(), n.getMonth() + 1, n.getDate());
};
export const serialToDate = (s: number) => new Date(EPOCH + Math.floor(s) * DAY); // UTC 기준 날짜 — getUTC* 로 읽는다

function formatDate(s: number) {
  if (!Number.isFinite(s)) return '';
  const d = serialToDate(s);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

const nf0 = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfG = new Intl.NumberFormat('en-US', { maximumFractionDigits: 10, useGrouping: false });

/** 화면에 보일 글자 */
export function formatValue(v: Value, nf?: NumFmt): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return v;
  if (!Number.isFinite(v)) return '#NUM!';
  switch (nf) {
    case 'n0': return nf0.format(v);
    case 'n2': return nf2.format(v);
    case 'p': return `${nfG.format(Math.round(v * 10000) / 100)}%`;
    case 'krw': return `₩${nf0.format(v)}`;
    case 'date': return formatDate(v);
    case 'text': return String(v);
    default: return nfG.format(v);
  }
}

/** 편집 칸에 넣을 원래 글자 — 수식은 '=' 붙여서 */
export function editText(cell: { v: Value; f?: string; s?: { nf?: NumFmt } } | undefined): string {
  if (!cell) return '';
  if (cell.f) return '=' + cell.f;
  if (cell.s?.nf === 'date' && typeof cell.v === 'number') return formatDate(cell.v);
  if (cell.s?.nf === 'p' && typeof cell.v === 'number') return `${nfG.format(Math.round(cell.v * 1e8) / 1e6)}%`;
  return formatValue(cell.v);
}

const NUMBER = /^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?$/;
const DATE = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})\.?$/;

/** 입력 글자 해석 — 숫자·백분율·원·날짜·참/거짓·수식. 맨 앞 ' 는 글자 그대로 */
/** 닫는 괄호를 빠뜨린 수식은 끝에 채운다(엑셀처럼 =SUM(A1:A3 → =SUM(A1:A3)) — 따옴표 안 괄호는 세지 않는다 */
function closeParens(f: string) {
  let open = 0;
  let quoted = false;
  for (const ch of f) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === '(') open++;
    else if (!quoted && ch === ')') open--;
  }
  return open > 0 && !quoted ? f + ')'.repeat(open) : f;
}

export function parseInput(text: string): { v: Value; f?: string; nf?: NumFmt } {
  const t = text.trim();
  if (t === '') return { v: null };
  if (t.startsWith("'")) return { v: text.slice(text.indexOf("'") + 1) };
  if (t.startsWith('=') && t.length > 1) return { v: null, f: closeParens(t.slice(1)) };
  if (/^true$/i.test(t)) return { v: true };
  if (/^false$/i.test(t)) return { v: false };
  const pct = /^([-+]?[\d,]*\.?\d+)\s*%$/.exec(t);
  if (pct && NUMBER.test(pct[1])) return { v: Number(pct[1].replace(/,/g, '')) / 100, nf: 'p' };
  const won = /^(?:₩\s*([-+]?[\d,]*\.?\d+)|([-+]?[\d,]*\.?\d+)\s*원)$/.exec(t);
  if (won && NUMBER.test(won[1] ?? won[2])) return { v: Number((won[1] ?? won[2]).replace(/,/g, '')), nf: 'krw' };
  if (NUMBER.test(t) && /\d/.test(t)) return { v: Number(t.replace(/,/g, '')), nf: t.includes(',') ? 'n0' : undefined };
  const d = DATE.exec(t);
  if (d) {
    const [y, m, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
    if (m >= 1 && m <= 12 && day >= 1 && day <= 31) return { v: dateToSerial(y, m, day), nf: 'date' };
  }
  return { v: text };
}

/** 글자를 숫자로 (수식 함수 안에서) — 못 바꾸면 null */
export function toNumber(v: Value): number | null {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === null || v === '') return 0;
  const p = parseInput(v);
  return typeof p.v === 'number' ? p.v : null;
}
