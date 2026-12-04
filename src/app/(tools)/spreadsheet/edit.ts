import { byText } from '@/lib/format';
// 통합 문서 고치기 — 범위 서식·행/열 넣고 빼기·채우기·정렬·복사 글자(TSV). 모두 새 객체를 돌려준다(되돌리기용)
import { remapRefs, renameSheetRefs, shiftRefs } from './formula';
import { parseInput } from './format';
import { addr, type Cell, type Range, MAX_COLS, MAX_ROWS, parseAddr, setCells, type Sheet, type Style, type Value, type Workbook } from './model';

export const replaceSheet = (wb: Workbook, sheet: Sheet): Workbook => ({ ...wb, sheets: wb.sheets.map((s) => (s.id === sheet.id ? sheet : s)) });

/** 입력 글자 → 칸 (기존 서식 유지, 숫자 형식은 입력에서 알아낸 것이 있으면 그것) */
export function cellFromInput(text: string, prev: Cell | undefined): Cell | null {
  const p = parseInput(text);
  const s: Style | undefined = prev?.s || p.nf ? { ...prev?.s, ...(p.nf && !prev?.s?.nf ? { nf: p.nf } : {}) } : undefined;
  if (p.f) return { v: null, f: p.f, ...(s ? { s } : {}) };
  if (p.v === null) return s && Object.keys(s).length ? { v: null, s } : null;
  return { v: p.v, ...(s ? { s } : {}) };
}

export function applyStyle(sheet: Sheet, g: Range, patch: Partial<Style> | ((s: Style) => Style)): Sheet {
  const changes: Record<string, Cell | null> = {};
  for (let r = g.r1; r <= g.r2; r++) {
    for (let c = g.c1; c <= g.c2; c++) {
      const a = addr(r, c);
      const prev = sheet.cells[a];
      const style = typeof patch === 'function' ? patch(prev?.s ?? {}) : { ...prev?.s, ...patch };
      for (const k of Object.keys(style) as (keyof Style)[]) if (style[k] === undefined) delete style[k];
      const empty = Object.keys(style).length === 0;
      if (!prev && empty) continue;
      changes[a] = { v: prev?.v ?? null, ...(prev?.f ? { f: prev.f } : {}), ...(empty ? {} : { s: style }) };
    }
  }
  return setCells(sheet, changes);
}

export function clearRange(sheet: Sheet, g: Range, what: 'all' | 'values'): Sheet {
  const changes: Record<string, Cell | null> = {};
  for (let r = g.r1; r <= g.r2; r++) {
    for (let c = g.c1; c <= g.c2; c++) {
      const a = addr(r, c);
      const prev = sheet.cells[a];
      if (!prev) continue;
      changes[a] = what === 'all' || !prev.s ? null : { v: null, s: prev.s };
    }
  }
  return setCells(sheet, changes);
}

// ── 행·열 넣고 빼기 ──
type Axis = 'row' | 'col';

function remapAll(wb: Workbook, target: Sheet, map: (r: number, c: number) => { r: number; c: number } | null): Workbook {
  // 모든 시트의 수식에서 target 시트 참조를 고친다
  return {
    ...wb,
    sheets: wb.sheets.map((s) => {
      let changed = false;
      const cells: Record<string, Cell> = {};
      for (const [a, cell] of Object.entries(s.cells)) {
        if (!cell.f) { cells[a] = cell; continue; }
        const f = remapRefs(cell.f, s.name, target.name, map);
        if (f !== cell.f) changed = true;
        cells[a] = f === cell.f ? cell : { ...cell, f };
      }
      return changed ? { ...s, cells } : s;
    }),
  };
}

export function insertLines(wb: Workbook, sheet: Sheet, axis: Axis, at: number, n: number): Workbook {
  const moved: Record<string, Cell> = {};
  for (const [a, cell] of Object.entries(sheet.cells)) {
    const p = parseAddr(a)!;
    const idx = axis === 'row' ? p.r : p.c;
    const np = idx >= at ? (axis === 'row' ? { r: p.r + n, c: p.c } : { r: p.r, c: p.c + n }) : p;
    if (np.r >= MAX_ROWS || np.c >= MAX_COLS) continue;
    moved[addr(np.r, np.c)] = cell;
  }
  const sizes = shiftSizes(axis === 'row' ? sheet.rowH : sheet.colW, at, n);
  const next: Sheet = {
    ...sheet, cells: moved,
    rows: axis === 'row' ? Math.min(MAX_ROWS, sheet.rows + n) : sheet.rows,
    cols: axis === 'col' ? Math.min(MAX_COLS, sheet.cols + n) : sheet.cols,
    ...(axis === 'row' ? { rowH: sizes } : { colW: sizes }),
  };
  const map = (r: number, c: number) => (axis === 'row' ? { r: r >= at ? r + n : r, c } : { r, c: c >= at ? c + n : c });
  return remapAll(replaceSheet(wb, next), next, map);
}

export function deleteLines(wb: Workbook, sheet: Sheet, axis: Axis, at: number, n: number): Workbook {
  const kept: Record<string, Cell> = {};
  for (const [a, cell] of Object.entries(sheet.cells)) {
    const p = parseAddr(a)!;
    const idx = axis === 'row' ? p.r : p.c;
    if (idx >= at && idx < at + n) continue;
    const np = idx >= at + n ? (axis === 'row' ? { r: p.r - n, c: p.c } : { r: p.r, c: p.c - n }) : p;
    kept[addr(np.r, np.c)] = cell;
  }
  const sizes = shiftSizes(axis === 'row' ? sheet.rowH : sheet.colW, at, -n);
  const next: Sheet = {
    ...sheet, cells: kept,
    rows: axis === 'row' ? Math.max(1, sheet.rows - n) : sheet.rows,
    cols: axis === 'col' ? Math.max(1, sheet.cols - n) : sheet.cols,
    ...(axis === 'row' ? { rowH: sizes } : { colW: sizes }),
  };
  const map = (r: number, c: number) => {
    const idx = axis === 'row' ? r : c;
    if (idx >= at && idx < at + n) return null;
    return axis === 'row' ? { r: idx >= at + n ? r - n : r, c } : { r, c: idx >= at + n ? c - n : c };
  };
  return remapAll(replaceSheet(wb, next), next, map);
}

function shiftSizes(sizes: Record<number, number>, at: number, n: number) {
  const out: Record<number, number> = {};
  for (const [k, v] of Object.entries(sizes)) {
    const i = Number(k);
    if (n < 0 && i >= at && i < at - n) continue;
    out[i >= at ? i + n : i] = v;
  }
  return out;
}

export function renameSheet(wb: Workbook, sheet: Sheet, name: string): Workbook {
  return {
    ...wb,
    sheets: wb.sheets.map((s) => {
      const cells: Record<string, Cell> = {};
      let changed = false;
      for (const [a, cell] of Object.entries(s.cells)) {
        if (!cell.f) { cells[a] = cell; continue; }
        const f = renameSheetRefs(cell.f, sheet.name, name);
        if (f !== cell.f) changed = true;
        cells[a] = f === cell.f ? cell : { ...cell, f };
      }
      const base = changed ? { ...s, cells } : s;
      return s.id === sheet.id ? { ...base, name } : base;
    }),
  };
}

// ── 복사·붙여넣기 ──
export interface Clip {
  text: string; // TSV (다른 프로그램용)
  cells: (Cell | null)[][]; // 우리 안에서 붙일 때 — 서식·수식 그대로
  from: { r: number; c: number };
}

export function copyRange(sheet: Sheet, g: Range, shown: (a: string) => string): Clip {
  const cells: (Cell | null)[][] = [];
  const lines: string[] = [];
  for (let r = g.r1; r <= g.r2; r++) {
    const row: (Cell | null)[] = [];
    const texts: string[] = [];
    for (let c = g.c1; c <= g.c2; c++) {
      const a = addr(r, c);
      row.push(sheet.cells[a] ?? null);
      const t = shown(a);
      texts.push(/[\t\n"]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
    }
    cells.push(row);
    lines.push(texts.join('\t'));
  }
  return { text: lines.join('\n'), cells, from: { r: g.r1, c: g.c1 } };
}

/** 붙여넣을 글자(TSV·CSV) → 2차원 글자 — 따옴표 안 줄바꿈·탭 지원 */
export function parseClipboardText(text: string): string[][] {
  const rows: string[][] = [[]];
  let cur = '';
  let quoted = false;
  const sep = text.includes('\t') ? '\t' : ',';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false;
      } else cur += ch;
    } else if (ch === '"' && cur === '') quoted = true;
    else if (ch === sep) { rows[rows.length - 1].push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      rows[rows.length - 1].push(cur);
      cur = '';
      rows.push([]);
    } else cur += ch;
  }
  rows[rows.length - 1].push(cur);
  if (rows.length > 1 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  return rows;
}

/** 붙여넣기 — 우리 복사본이면 서식·수식(상대 참조 옮김), 아니면 글자 해석 */
export function paste(sheet: Sheet, at: { r: number; c: number }, clip: Clip | null, text: string): { sheet: Sheet; range: Range } {
  const changes: Record<string, Cell | null> = {};
  let h = 0, w = 0;
  if (clip && clip.text === text) {
    h = clip.cells.length;
    w = clip.cells[0]?.length ?? 0;
    clip.cells.forEach((row, dr) => row.forEach((cell, dc) => {
      const r = at.r + dr, c = at.c + dc;
      if (r >= MAX_ROWS || c >= MAX_COLS) return;
      changes[addr(r, c)] = cell ? (cell.f ? { ...cell, f: shiftRefs(cell.f, at.r - clip.from.r, at.c - clip.from.c) } : cell) : null;
    }));
  } else {
    const grid = parseClipboardText(text);
    h = grid.length;
    w = Math.max(...grid.map((g) => g.length));
    grid.forEach((row, dr) => row.forEach((t, dc) => {
      const r = at.r + dr, c = at.c + dc;
      if (r >= MAX_ROWS || c >= MAX_COLS) return;
      const a = addr(r, c);
      changes[a] = cellFromInput(t, sheet.cells[a]);
    }));
  }
  return { sheet: setCells(sheet, changes), range: { r1: at.r, c1: at.c, r2: at.r + Math.max(0, h - 1), c2: at.c + Math.max(0, w - 1) } };
}

// ── 채우기 핸들 ──
/** source 범위를 target 범위(한 방향으로 늘린 것)까지 채운다 — 숫자 등차·글자 반복·수식 참조 옮김 */
export function fill(sheet: Sheet, source: Range, target: Range): Sheet {
  const changes: Record<string, Cell | null> = {};
  const down = target.r2 > source.r2 || target.r1 < source.r1;
  const forward = down ? target.r2 > source.r2 : target.c2 > source.c2;
  const srcLen = down ? source.r2 - source.r1 + 1 : source.c2 - source.c1 + 1;
  const lines = down ? source.c2 - source.c1 + 1 : source.r2 - source.r1 + 1;
  const total = down ? target.r2 - target.r1 + 1 : target.c2 - target.c1 + 1;
  for (let line = 0; line < lines; line++) {
    const src: (Cell | undefined)[] = [];
    for (let i = 0; i < srcLen; i++) src.push(sheet.cells[addr(down ? source.r1 + i : source.r1 + line, down ? source.c1 + line : source.c1 + i)]);
    const numeric = src.every((x) => x && !x.f && typeof x.v === 'number');
    let step = 1;
    if (numeric && srcLen >= 2) {
      const vals = src.map((x) => x!.v as number);
      step = vals[1] - vals[0];
      if (vals.some((v, i) => i > 0 && Math.abs(v - vals[i - 1] - step) > 1e-9)) step = 0;
    }
    for (let k = 0; k < total - srcLen; k++) {
      const i = k % srcLen; // 원본에서 몇 번째 칸을 본뜨는지
      const offset = forward ? srcLen + k : -(k + 1); // 원본 첫 칸 기준 위치
      const r = down ? source.r1 + offset : source.r1 + line;
      const c = down ? source.c1 + line : source.c1 + offset;
      if (r < 0 || c < 0 || r >= MAX_ROWS || c >= MAX_COLS) continue;
      const base = forward ? src[i] : src[srcLen - 1 - i];
      const a = addr(r, c);
      if (!base) { changes[a] = null; continue; }
      if (base.f) {
        const baseOffset = forward ? i : srcLen - 1 - i;
        const d = offset - baseOffset;
        changes[a] = { ...base, f: shiftRefs(base.f, down ? d : 0, down ? 0 : d) };
      } else if (numeric) {
        const edge = forward ? (src[srcLen - 1]!.v as number) : (src[0]!.v as number);
        changes[a] = { ...base, v: edge + (forward ? k + 1 : -(k + 1)) * step };
      } else changes[a] = base;
    }
  }
  return setCells(sheet, changes);
}

// ── 정렬 ──
/** 범위의 줄을 byCol 열 값으로 — 빈 칸은 늘 뒤. 수식은 옮긴 만큼 상대 참조도 옮긴다 */
export function sortRange(sheet: Sheet, g: Range, byCol: number, asc: boolean, shown: (r: number, c: number) => Value): Sheet {
  const rows: { orig: number; cells: (Cell | undefined)[]; key: Value }[] = [];
  for (let r = g.r1; r <= g.r2; r++) {
    const cells: (Cell | undefined)[] = [];
    for (let c = g.c1; c <= g.c2; c++) cells.push(sheet.cells[addr(r, c)]);
    rows.push({ orig: r, cells, key: shown(r, byCol) });
  }
  const rank = (v: Value) => (v === null || v === '' ? 3 : typeof v === 'number' ? 0 : typeof v === 'boolean' ? 2 : 1);
  rows.sort((a, b) => {
    const ra = rank(a.key), rb = rank(b.key);
    if (ra === 3 || rb === 3) return ra - rb;
    if (ra !== rb) return asc ? ra - rb : rb - ra;
    const d = typeof a.key === 'number' && typeof b.key === 'number' ? a.key - b.key : byText(String(a.key), String(b.key));
    return (asc ? d : -d) || a.orig - b.orig;
  });
  const changes: Record<string, Cell | null> = {};
  rows.forEach((row, i) => {
    const r = g.r1 + i;
    row.cells.forEach((cell, j) => {
      changes[addr(r, g.c1 + j)] = cell ? (cell.f ? { ...cell, f: shiftRefs(cell.f, r - row.orig, 0) } : cell) : null;
    });
  });
  return setCells(sheet, changes);
}

/** 범위의 숫자 통계 (상태 줄) */
export function stats(values: Value[]) {
  const n = values.filter((v): v is number => typeof v === 'number');
  const count = values.filter((v) => v !== null && v !== '').length;
  return { count, sum: n.reduce((s, v) => s + v, 0), avg: n.length ? n.reduce((s, v) => s + v, 0) / n.length : null, numbers: n.length };
}
