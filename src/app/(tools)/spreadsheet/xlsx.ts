// xlsx·csv·tsv 열기·저장 — SheetJS(이미 들어 있는 라이브러리)를 쓰는 순간 불러온다
// 무료판은 굵게·색 같은 서식을 못 쓴다 → xlsx 로 저장하면 값·수식·열 너비만 남는다 (우리 보관엔 서식이 남음)
import { addr, type Cell, DEFAULT_COL_W, MIN_COLS, MIN_ROWS, newId, type Sheet, type Workbook } from './model';
import { dateToSerial } from './format';

export async function readFile(file: File): Promise<Workbook> {
  const XLSX = await import('xlsx');
  const book = XLSX.read(await file.arrayBuffer(), { cellDates: false, cellNF: false });
  const sheets: Sheet[] = book.SheetNames.map((name) => {
    const ws = book.Sheets[name];
    const cells: Record<string, Cell> = {};
    const ref = ws['!ref'];
    let rows = MIN_ROWS, cols = MIN_COLS;
    if (ref) {
      const range = XLSX.utils.decode_range(ref);
      rows = Math.max(rows, range.e.r + 1);
      cols = Math.max(cols, range.e.c + 1);
      for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
          const a = addr(r, c);
          const x = ws[a];
          if (!x) continue;
          const cell: Cell = { v: null };
          if (x.f) cell.f = String(x.f);
          if (x.t === 'n') cell.v = Number(x.v);
          else if (x.t === 'b') cell.v = Boolean(x.v);
          else if (x.t === 'd') {
            const d = x.v as Date;
            cell.v = dateToSerial(d.getFullYear(), d.getMonth() + 1, d.getDate());
            cell.s = { nf: 'date' };
          } else if (x.v !== undefined && x.v !== null) cell.v = String(x.v);
          // 날짜 서식(일련번호)은 엑셀 숫자 형식 글자로 짐작
          if (x.t === 'n' && typeof x.z === 'string' && /[ymd]/i.test(x.z) && !/[#0]/.test(x.z)) cell.s = { nf: 'date' };
          else if (x.t === 'n' && typeof x.z === 'string' && x.z.includes('%')) cell.s = { nf: 'p' };
          if (cell.v === null && !cell.f) continue;
          cells[a] = cell;
        }
      }
    }
    const colW: Record<number, number> = {};
    (ws['!cols'] ?? []).forEach((c, i) => {
      if (c?.wpx) colW[i] = Math.round(c.wpx);
      else if (c?.wch) colW[i] = Math.round(c.wch * 7 + 5);
    });
    return { id: newId(), name, cells, colW, rowH: {}, rows, cols };
  });
  return { sheets: sheets.length ? sheets : [{ id: newId(), name: 'Sheet1', cells: {}, colW: {}, rowH: {}, rows: MIN_ROWS, cols: MIN_COLS }], active: 0 };
}

type Computed = Record<string, Record<string, import('./model').Value>>;

export async function writeXlsx(wb: Workbook, computed: Computed): Promise<Blob> {
  const XLSX = await import('xlsx');
  const book = XLSX.utils.book_new();
  for (const s of wb.sheets) {
    const ws: Record<string, unknown> = {};
    let maxR = 0, maxC = 0;
    for (const [a, cell] of Object.entries(s.cells)) {
      const m = /^([A-Z]+)(\d+)$/.exec(a);
      if (!m) continue;
      const { r, c } = XLSX.utils.decode_cell(a);
      maxR = Math.max(maxR, r);
      maxC = Math.max(maxC, c);
      const v = cell.f ? computed[s.id]?.[a] ?? null : cell.v;
      const x: Record<string, unknown> = {};
      if (cell.f) x.f = cell.f;
      if (typeof v === 'number') { x.t = 'n'; x.v = v; }
      else if (typeof v === 'boolean') { x.t = 'b'; x.v = v; }
      else if (v === null) { x.t = 'z'; }
      else { x.t = 's'; x.v = v; }
      if (cell.s?.nf === 'date') x.z = 'yyyy-mm-dd';
      else if (cell.s?.nf === 'p') x.z = '0.00%';
      else if (cell.s?.nf === 'n0' || cell.s?.nf === 'krw') x.z = '#,##0';
      else if (cell.s?.nf === 'n2') x.z = '#,##0.00';
      ws[a] = x;
    }
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    const cols: { wpx: number }[] = [];
    for (let c = 0; c <= maxC; c++) cols.push({ wpx: s.colW[c] ?? DEFAULT_COL_W });
    ws['!cols'] = cols;
    XLSX.utils.book_append_sheet(book, ws as import('xlsx').WorkSheet, s.name.slice(0, 31));
  }
  const out = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** 지금 시트를 CSV 로 (보이는 값) */
export function toCsv(sheet: Sheet, computed: Computed, shown: (a: string) => string): string {
  let maxR = -1, maxC = -1;
  for (const a of Object.keys(sheet.cells)) {
    const m = /^([A-Z]+)(\d+)$/.exec(a);
    if (!m) continue;
    let c = 0;
    for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
    maxC = Math.max(maxC, c - 1);
    maxR = Math.max(maxR, parseInt(m[2], 10) - 1);
  }
  const lines: string[] = [];
  for (let r = 0; r <= maxR; r++) {
    const row: string[] = [];
    for (let c = 0; c <= maxC; c++) {
      const v = shown(addr(r, c));
      row.push(/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    }
    lines.push(row.join(','));
  }
  void computed;
  return '﻿' + lines.join('\n');
}
