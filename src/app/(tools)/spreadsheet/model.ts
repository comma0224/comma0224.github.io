// 표 계산기 — 데이터 모양. 값이 있는 칸만 든다(희소). 칸 주소는 "A1" 글자(0부터 세는 행·열 → 주소)
// 수식 칸은 f 에 '=' 뺀 식을 두고 계산 결과는 따로(calc.ts) — 저장물엔 식만 남긴다

export type Value = string | number | boolean | null;

/** 숫자 형식 — g 일반 · n0 천 단위 · n2 소수 2자리 · p 백분율 · krw 원 · date 날짜(엑셀 일련번호) · text 글자 그대로 */
export type NumFmt = 'g' | 'n0' | 'n2' | 'p' | 'krw' | 'date' | 'text';

export interface Style {
  b?: 1; // 굵게
  i?: 1; // 기울임
  u?: 1; // 밑줄
  s?: 1; // 취소선
  a?: 'l' | 'c' | 'r'; // 가로 정렬
  fc?: string; // 글자색
  bg?: string; // 배경색
  nf?: NumFmt;
  w?: 1; // 줄바꿈
}

export interface Cell {
  v: Value;
  /** 수식 ('=' 뺀 것) */
  f?: string;
  s?: Style;
}

export interface Sheet {
  id: string;
  name: string;
  cells: Record<string, Cell>;
  /** 기본값과 다른 열 너비·행 높이만 */
  colW: Record<number, number>;
  rowH: Record<number, number>;
  rows: number;
  cols: number;
}

export interface Workbook {
  sheets: Sheet[];
  active: number;
}

export const DEFAULT_COL_W = 96;
export const DEFAULT_ROW_H = 24;
export const MIN_ROWS = 200;
export const MIN_COLS = 26;
export const MAX_ROWS = 100_000;
export const MAX_COLS = 702; // ZZ

export const newId = () => Math.random().toString(36).slice(2, 10);

export function colName(c: number): string {
  let s = '';
  let n = c;
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export const addr = (r: number, c: number) => colName(c) + (r + 1);

const ADDR = /^\$?([A-Za-z]{1,3})\$?(\d{1,7})$/;

export function parseAddr(s: string): { r: number; c: number } | null {
  const m = ADDR.exec(s.trim());
  if (!m) return null;
  const c = colIndex(m[1]);
  const r = parseInt(m[2], 10) - 1;
  if (c < 0 || c >= MAX_COLS || r < 0 || r >= MAX_ROWS) return null;
  return { r, c };
}

export function newSheet(name: string): Sheet {
  return { id: newId(), name, cells: {}, colW: {}, rowH: {}, rows: MIN_ROWS, cols: MIN_COLS };
}

export const newWorkbook = (): Workbook => ({ sheets: [newSheet('Sheet1')], active: 0 });

/** 칸 바꾸기 — null 이면 비움. 새 시트 객체를 돌려준다(원본은 그대로) */
export function setCells(sheet: Sheet, changes: Record<string, Cell | null>): Sheet {
  const cells = { ...sheet.cells };
  let rows = sheet.rows;
  let cols = sheet.cols;
  for (const [a, cell] of Object.entries(changes)) {
    if (!cell || (cell.v === null && !cell.f && !cell.s)) delete cells[a];
    else {
      cells[a] = cell;
      const p = parseAddr(a);
      if (p) {
        if (p.r + 1 > rows) rows = Math.min(MAX_ROWS, p.r + 1);
        if (p.c + 1 > cols) cols = Math.min(MAX_COLS, p.c + 1);
      }
    }
  }
  return { ...sheet, cells, rows, cols };
}

/** 값이 있는 범위 (없으면 null) */
export function usedRange(sheet: Sheet): { r1: number; c1: number; r2: number; c2: number } | null {
  let r1 = Infinity, c1 = Infinity, r2 = -1, c2 = -1;
  for (const a of Object.keys(sheet.cells)) {
    const p = parseAddr(a);
    if (!p) continue;
    r1 = Math.min(r1, p.r); c1 = Math.min(c1, p.c); r2 = Math.max(r2, p.r); c2 = Math.max(c2, p.c);
  }
  return r2 < 0 ? null : { r1, c1, r2, c2 };
}

export interface Range {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

export function uniqueSheetName(wb: Workbook, base: string) {
  const names = new Set(wb.sheets.map((s) => s.name));
  if (!names.has(base)) return base;
  for (let i = 2; ; i++) if (!names.has(`${base}${i}`)) return `${base}${i}`;
}
