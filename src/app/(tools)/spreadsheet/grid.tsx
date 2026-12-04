'use client';

import { type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { formatValue } from './format';
import { isError } from './formula';
import { addr, colName, DEFAULT_COL_W, DEFAULT_ROW_H, type Range, type Sheet, type Value } from './model';

// 격자 — 보이는 행·열만 그리는 가상 스크롤. 머리글은 sticky, 칸은 절대 위치. 선택·편집·크기 조절·채우기 핸들을 여기서 처리한다
// 좌표: scroll container 기준. 머리글 폭 HEAD_W, 높이 HEAD_H

const HEAD_W = 44;
const HEAD_H = 24;

export interface Selection {
  r: number; // 활성 칸
  c: number;
  r2: number; // 범위 반대쪽 모서리
  c2: number;
}

export interface Editing {
  r: number;
  c: number;
  text: string;
  /** 글자를 쳐서 시작했으면 방향키로 끝내고 옮긴다 (F2·더블클릭은 글자 안에서 커서 이동) */
  byTyping: boolean;
}

export const selRange = (s: Selection): Range => ({ r1: Math.min(s.r, s.r2), c1: Math.min(s.c, s.c2), r2: Math.max(s.r, s.r2), c2: Math.max(s.c, s.c2) });

interface Props {
  sheet: Sheet;
  computed: Record<string, Value>;
  selection: Selection;
  onSelect: (s: Selection) => void;
  editing: Editing | null;
  onEditStart: (r: number, c: number, text: string, byTyping: boolean) => void;
  onEditChange: (text: string) => void;
  onEditCommit: (move: 'down' | 'right' | 'up' | 'left' | 'stay') => void;
  onEditCancel: () => void;
  onResize: (axis: 'row' | 'col', index: number, size: number) => void;
  onFill: (source: Range, target: Range) => void;
  onDelete: () => void;
  /** 격자가 처리하지 않은 키 (Ctrl 단축키 등) */
  onKey?: (e: KeyboardEvent) => void;
}

// 누적 위치 — positions[i] = i 번째 선의 시작 (0 ~ n)
function prefix(n: number, sizes: Record<number, number>, def: number) {
  const out = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) out[i + 1] = out[i] + (sizes[i] ?? def);
  return out;
}

function indexAt(pos: Float64Array, x: number) {
  let lo = 0, hi = pos.length - 2;
  if (x <= 0) return 0;
  if (x >= pos[hi + 1]) return hi;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pos[mid] <= x) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

const OVERSCAN = 3;

export default function Grid(p: Props) {
  const { sheet, computed, selection, editing } = p;
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [scroll, setScroll] = useState({ top: 0, left: 0 });
  const [size, setSize] = useState({ w: 800, h: 400 });
  const [resizing, setResizing] = useState<{ axis: 'row' | 'col'; index: number; start: number; origin: number; size: number } | null>(null);
  const [fillTarget, setFillTarget] = useState<Range | null>(null);
  const gesture = useRef<{ kind: 'select' | 'fill' | 'resize' } | null>(null);

  const colPos = useMemo(() => prefix(sheet.cols, sheet.colW, DEFAULT_COL_W), [sheet.cols, sheet.colW]);
  const rowPos = useMemo(() => prefix(sheet.rows, sheet.rowH, DEFAULT_ROW_H), [sheet.rows, sheet.rowH]);
  const totalW = colPos[sheet.cols];
  const totalH = rowPos[sheet.rows];

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // 활성 칸이 보이게 스크롤
  useEffect(() => {
    const el = box.current;
    if (!el || editing) return;
    const x1 = colPos[selection.c], x2 = colPos[selection.c + 1];
    const y1 = rowPos[selection.r], y2 = rowPos[selection.r + 1];
    const viewW = el.clientWidth - HEAD_W, viewH = el.clientHeight - HEAD_H;
    if (x1 < el.scrollLeft) el.scrollLeft = x1;
    else if (x2 > el.scrollLeft + viewW) el.scrollLeft = x2 - viewW;
    if (y1 < el.scrollTop) el.scrollTop = y1;
    else if (y2 > el.scrollTop + viewH) el.scrollTop = y2 - viewH;
  }, [selection.r, selection.c, colPos, rowPos, editing]);

  useEffect(() => {
    if (editing) input.current?.focus();
  }, [editing?.r, editing?.c]); // eslint-disable-line react-hooks/exhaustive-deps -- 편집 칸이 바뀔 때만

  // 편집을 끝내면(Enter·Tab·Esc) 편집 칸이 사라져 포커스가 body 로 빠진다 — 격자로 돌려 이어서 치고 방향키를 쓰게.
  // 다른 곳을 눌러 끝냈으면(입력줄·버튼) 그쪽 포커스를 그대로 둔다
  const isEditing = !!editing;
  const wasEditing = useRef(false);
  useEffect(() => {
    if (isEditing) wasEditing.current = true;
    else if (wasEditing.current) {
      wasEditing.current = false;
      if (!document.activeElement || document.activeElement === document.body) box.current?.focus({ preventScroll: true });
    }
  }, [isEditing]);

  const first = { r: Math.max(0, indexAt(rowPos, scroll.top) - OVERSCAN), c: Math.max(0, indexAt(colPos, scroll.left) - OVERSCAN) };
  const last = { r: Math.min(sheet.rows - 1, indexAt(rowPos, scroll.top + size.h) + OVERSCAN), c: Math.min(sheet.cols - 1, indexAt(colPos, scroll.left + size.w) + OVERSCAN) };
  const range = selRange(selection);

  const cellAt = (clientX: number, clientY: number) => {
    const el = box.current!;
    const b = el.getBoundingClientRect();
    const x = clientX - b.left + el.scrollLeft - HEAD_W;
    const y = clientY - b.top + el.scrollTop - HEAD_H;
    return { r: indexAt(rowPos, Math.max(0, y)), c: indexAt(colPos, Math.max(0, x)), x, y, hx: clientX - b.left, hy: clientY - b.top };
  };

  function onPointerDown(e: RPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target === input.current) return;
    const { r, c, x, y, hx, hy } = cellAt(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    // 머리글 경계 → 크기 조절
    if (hy < HEAD_H && hx >= HEAD_W) {
      const edge = nearEdge(colPos, x);
      if (edge !== null) {
        gesture.current = { kind: 'resize' };
        setResizing({ axis: 'col', index: edge, start: e.clientX, origin: colPos[edge + 1] - colPos[edge], size: colPos[edge + 1] - colPos[edge] });
        return;
      }
      p.onSelect({ r: 0, c, r2: sheet.rows - 1, c2: c });
      gesture.current = { kind: 'select' };
      return;
    }
    if (hx < HEAD_W && hy >= HEAD_H) {
      const edge = nearEdge(rowPos, y);
      if (edge !== null) {
        gesture.current = { kind: 'resize' };
        setResizing({ axis: 'row', index: edge, start: e.clientY, origin: rowPos[edge + 1] - rowPos[edge], size: rowPos[edge + 1] - rowPos[edge] });
        return;
      }
      p.onSelect({ r, c: 0, r2: r, c2: sheet.cols - 1 });
      gesture.current = { kind: 'select' };
      return;
    }
    if (hx < HEAD_W && hy < HEAD_H) {
      p.onSelect({ r: 0, c: 0, r2: sheet.rows - 1, c2: sheet.cols - 1 });
      return;
    }
    if (target.dataset.fill) {
      gesture.current = { kind: 'fill' };
      setFillTarget(range);
      return;
    }
    if (editing) p.onEditCommit('stay');
    gesture.current = { kind: 'select' };
    if (e.shiftKey) p.onSelect({ ...selection, r2: r, c2: c });
    else p.onSelect({ r, c, r2: r, c2: c });
    box.current?.focus({ preventScroll: true });
  }

  function onPointerMove(e: RPointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g) {
      // 커서 모양 — 머리글 경계
      const { x, y, hx, hy } = cellAt(e.clientX, e.clientY);
      const el = e.currentTarget;
      el.style.cursor = hy < HEAD_H && hx >= HEAD_W && nearEdge(colPos, x) !== null ? 'col-resize'
        : hx < HEAD_W && hy >= HEAD_H && nearEdge(rowPos, y) !== null ? 'row-resize' : '';
      return;
    }
    if (g.kind === 'resize' && resizing) {
      const delta = (resizing.axis === 'col' ? e.clientX : e.clientY) - resizing.start;
      setResizing({ ...resizing, size: Math.max(resizing.axis === 'col' ? 24 : 16, resizing.origin + delta) });
      return;
    }
    const { r, c } = cellAt(e.clientX, e.clientY);
    if (g.kind === 'select') {
      if (r !== selection.r2 || c !== selection.c2) p.onSelect({ ...selection, r2: r, c2: c });
    } else if (g.kind === 'fill') {
      // 범위 밖으로 더 멀리 나간 축으로만 늘린다
      const dr = r < range.r1 ? r - range.r1 : r > range.r2 ? r - range.r2 : 0;
      const dc = c < range.c1 ? c - range.c1 : c > range.c2 ? c - range.c2 : 0;
      if (Math.abs(dr) >= Math.abs(dc)) setFillTarget({ ...range, r1: Math.min(range.r1, r), r2: Math.max(range.r2, r) });
      else setFillTarget({ ...range, c1: Math.min(range.c1, c), c2: Math.max(range.c2, c) });
    }
  }

  function onPointerUp() {
    const g = gesture.current;
    gesture.current = null;
    if (g?.kind === 'resize' && resizing) {
      p.onResize(resizing.axis, resizing.index, Math.round(resizing.size));
      setResizing(null);
    } else if (g?.kind === 'fill' && fillTarget) {
      if (fillTarget.r1 !== range.r1 || fillTarget.r2 !== range.r2 || fillTarget.c1 !== range.c1 || fillTarget.c2 !== range.c2) {
        p.onFill(range, fillTarget);
        p.onSelect({ r: fillTarget.r1, c: fillTarget.c1, r2: fillTarget.r2, c2: fillTarget.c2 });
      }
      setFillTarget(null);
    }
  }

  function onDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    const { r, c, hx, hy } = cellAt(e.clientX, e.clientY);
    if (hx < HEAD_W || hy < HEAD_H) return;
    p.onEditStart(r, c, currentText(r, c), false);
  }

  const currentText = (r: number, c: number) => {
    const cell = sheet.cells[addr(r, c)];
    if (!cell) return '';
    if (cell.f) return '=' + cell.f;
    if (cell.s?.nf === 'date' && typeof cell.v === 'number') return formatValue(cell.v, 'date');
    if (cell.s?.nf === 'p' && typeof cell.v === 'number') return `${Math.round(cell.v * 1e8) / 1e6}%`;
    return formatValue(cell.v);
  };

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (editing) return; // 편집 칸이 처리
    const mod = e.ctrlKey || e.metaKey;
    const move = (dr: number, dc: number) => {
      e.preventDefault();
      const r = Math.min(sheet.rows - 1, Math.max(0, (e.shiftKey ? selection.r2 : selection.r) + dr));
      const c = Math.min(sheet.cols - 1, Math.max(0, (e.shiftKey ? selection.c2 : selection.c) + dc));
      p.onSelect(e.shiftKey ? { ...selection, r2: r, c2: c } : { r, c, r2: r, c2: c });
    };
    const jump = (dr: number, dc: number) => {
      // Ctrl+방향키: 값이 있는 끝까지
      let r = selection.r, c = selection.c;
      const has = (rr: number, cc: number) => !!sheet.cells[addr(rr, cc)];
      const startHas = has(r, c);
      for (;;) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= sheet.rows || nc >= sheet.cols) break;
        if (startHas ? !has(nr, nc) : has(nr, nc)) {
          if (!startHas) { r = nr; c = nc; }
          break;
        }
        r = nr; c = nc;
      }
      e.preventDefault();
      p.onSelect(e.shiftKey ? { ...selection, r2: r, c2: c } : { r, c, r2: r, c2: c });
    };
    switch (e.key) {
      case 'ArrowDown': return mod ? jump(1, 0) : move(1, 0);
      case 'ArrowUp': return mod ? jump(-1, 0) : move(-1, 0);
      case 'ArrowRight': return mod ? jump(0, 1) : move(0, 1);
      case 'ArrowLeft': return mod ? jump(0, -1) : move(0, -1);
      case 'Tab': return move(0, e.shiftKey ? -1 : 1);
      case 'Enter': {
        e.preventDefault();
        return p.onEditStart(selection.r, selection.c, currentText(selection.r, selection.c), false);
      }
      case 'F2': {
        e.preventDefault();
        return p.onEditStart(selection.r, selection.c, currentText(selection.r, selection.c), false);
      }
      case 'Delete': case 'Backspace': {
        e.preventDefault();
        return p.onDelete();
      }
      case 'Home': return (e.preventDefault(), p.onSelect(mod ? { r: 0, c: 0, r2: 0, c2: 0 } : { ...selection, c: 0, r2: selection.r, c2: 0 }));
      case 'PageDown': return move(Math.max(1, Math.floor((size.h - HEAD_H) / DEFAULT_ROW_H)), 0);
      case 'PageUp': return move(-Math.max(1, Math.floor((size.h - HEAD_H) / DEFAULT_ROW_H)), 0);
      case 'Escape': return;
    }
    if (mod && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      return p.onSelect({ r: 0, c: 0, r2: sheet.rows - 1, c2: sheet.cols - 1 });
    }
    if (!mod && !e.altKey && e.key.length === 1) {
      e.preventDefault();
      return p.onEditStart(selection.r, selection.c, e.key, true);
    }
    p.onKey?.(e);
  }

  function onInputKey(e: KeyboardEvent<HTMLInputElement>) {
    if (!editing) return;
    if (e.nativeEvent.isComposing) return; // 한글 조합 중 Enter·Tab 은 글자 확정
    if (e.key === 'Enter') { e.preventDefault(); return p.onEditCommit(e.shiftKey ? 'up' : 'down'); }
    if (e.key === 'Tab') { e.preventDefault(); return p.onEditCommit(e.shiftKey ? 'left' : 'right'); }
    if (e.key === 'Escape') { e.preventDefault(); return p.onEditCancel(); }
    if (editing.byTyping && !editing.text.startsWith('=')) {
      if (e.key === 'ArrowDown') { e.preventDefault(); return p.onEditCommit('down'); }
      if (e.key === 'ArrowUp') { e.preventDefault(); return p.onEditCommit('up'); }
      if (e.key === 'ArrowRight' && input.current && input.current.selectionStart === editing.text.length) { e.preventDefault(); return p.onEditCommit('right'); }
      if (e.key === 'ArrowLeft' && input.current && input.current.selectionStart === 0) { e.preventDefault(); return p.onEditCommit('left'); }
    }
    e.stopPropagation();
  }

  // ── 그리기 ──
  const rows: React.ReactNode[] = [];
  for (let r = first.r; r <= last.r; r++) {
    const top = rowPos[r];
    const h = rowPos[r + 1] - top;
    for (let c = first.c; c <= last.c; c++) {
      const a = addr(r, c);
      const cell = sheet.cells[a];
      const left = colPos[c];
      const w = colPos[c + 1] - left;
      const v = cell ? (cell.f ? computed[a] ?? null : cell.v) : null;
      const text = cell ? formatValue(v, cell.s?.nf) : '';
      const s = cell?.s;
      const style: CSSProperties = { left, top, width: w, height: h };
      if (s?.fc) style.color = s.fc;
      // 배경색만 칠한 칸은 글자를 늘 검정으로 — 다크 화면의 밝은 글자가 노랑·흰 배경 위에서 안 보이던 것
      else if (s?.bg) style.color = 'var(--color-ink)';
      if (s?.bg) style.backgroundColor = s.bg;
      const align = s?.a ?? (typeof v === 'number' || (typeof v === 'boolean') ? 'r' : 'l');
      rows.push(
        <div
          key={a}
          className={cn('absolute overflow-hidden border-r border-b border-neutral-300 px-1 text-xs leading-none', s?.w ? 'whitespace-pre-wrap break-all' : 'whitespace-nowrap',
            s?.b && 'font-bold', s?.i && 'italic', (s?.u || s?.s) && 'underline', s?.s && 'line-through',
            align === 'r' ? 'text-right' : align === 'c' ? 'text-center' : 'text-left',
            isError(v) && 'text-danger-text')}
          style={{ ...style, paddingTop: s?.w ? 4 : (h - 12) / 2, textDecorationLine: s?.u && s?.s ? 'underline line-through' : undefined }}
        >
          {text}
        </div>,
      );
    }
  }

  const rect = (g: Range) => ({ left: colPos[g.c1], top: rowPos[g.r1], width: colPos[g.c2 + 1] - colPos[g.c1], height: rowPos[g.r2 + 1] - rowPos[g.r1] });
  const selRect = rect(range);
  const activeRect = rect({ r1: selection.r, c1: selection.c, r2: selection.r, c2: selection.c });
  const multi = range.r1 !== range.r2 || range.c1 !== range.c2;

  const colHeads: React.ReactNode[] = [];
  for (let c = first.c; c <= last.c; c++) {
    const sel = c >= range.c1 && c <= range.c2;
    colHeads.push(
      <div key={c} className={cn('absolute top-0 flex h-full items-center justify-center border-r border-b border-border text-xs text-muted-foreground select-none', sel && 'bg-primary-soft text-primary-text font-semibold')}
        style={{ left: HEAD_W + colPos[c], width: colPos[c + 1] - colPos[c] }}>
        {colName(c)}
      </div>,
    );
  }
  const rowHeads: React.ReactNode[] = [];
  for (let r = first.r; r <= last.r; r++) {
    const sel = r >= range.r1 && r <= range.r2;
    rowHeads.push(
      <div key={r} className={cn('absolute flex w-full items-center justify-center border-r border-b border-border font-mono text-xs text-muted-foreground tabular-nums select-none', sel && 'bg-primary-soft text-primary-text font-semibold')}
        style={{ top: rowPos[r], height: rowPos[r + 1] - rowPos[r] }}>
        {r + 1}
      </div>,
    );
  }

  const editRect = editing ? rect({ r1: editing.r, c1: editing.c, r2: editing.r, c2: editing.c }) : null;
  const resizeLine = resizing && (resizing.axis === 'col'
    ? { left: HEAD_W + colPos[resizing.index] + resizing.size - scroll.left, top: 0, width: 1, height: '100%' }
    : { top: HEAD_H + rowPos[resizing.index] + resizing.size - scroll.top, left: 0, height: 1, width: '100%' });

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[4px] border border-neutral-300 bg-background">
      <div
        ref={box}
        tabIndex={0}
        role="grid"
        aria-label="표"
        className="h-full w-full overflow-auto outline-none focus-visible:outline-none"
        onScroll={(e) => setScroll({ top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft })}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
      >
        <div className="relative" style={{ width: HEAD_W + totalW, height: HEAD_H + totalH }}>
          {/* 열 머리글 (위에 붙음) */}
          <div className="sticky top-0 z-20 bg-background" style={{ height: HEAD_H, width: HEAD_W + totalW }}>
            <div className="sticky left-0 z-30 border-r border-b border-border bg-background" style={{ width: HEAD_W, height: HEAD_H }} />
            {colHeads}
          </div>
          {/* 행 머리글 (왼쪽에 붙음) */}
          <div className="sticky left-0 z-10 bg-background" style={{ width: HEAD_W, height: totalH, marginTop: 0 }}>
            {rowHeads}
          </div>
          {/* 칸 — 문서 바탕(paper: 라이트 흰색·다크 밝은 회색)·검은 글자. 어둡게 고른 글자색이 다크 바탕에서 안 보였다(2026-10-22), 다크에서 흰색은 눈부셔 회색으로(2026-11-01) */}
          <div className="absolute bg-paper text-neutral-900" style={{ left: HEAD_W, top: HEAD_H, width: totalW, height: totalH }}>
            {rows}
            {multi && <div className="pointer-events-none absolute border border-primary bg-primary-soft opacity-40" style={selRect} />}
            <div className="pointer-events-none absolute border-2 border-primary" style={activeRect} />
            {fillTarget && <div className="pointer-events-none absolute border border-dashed border-primary" style={rect(fillTarget)} />}
            {!editing && (
              <div data-fill="1" className="absolute h-[7px] w-[7px] cursor-crosshair border border-white bg-primary"
                style={{ left: selRect.left + selRect.width - 4, top: selRect.top + selRect.height - 4 }} />
            )}
            {editing && editRect && (
              <input
                ref={input}
                className="absolute z-10 rounded-none border-2 border-primary bg-paper px-1 text-xs text-neutral-900 outline-none"
                style={{ left: editRect.left, top: editRect.top, minWidth: editRect.width, width: Math.max(editRect.width, editing.text.length * 8 + 16), height: editRect.height }}
                value={editing.text}
                onChange={(e) => p.onEditChange(e.target.value)}
                onKeyDown={onInputKey}
                onBlur={() => p.onEditCommit('stay')}
                aria-label={`${addr(editing.r, editing.c)} 편집`}
              />
            )}
          </div>
        </div>
      </div>
      {resizeLine && <div className="pointer-events-none absolute z-40 bg-primary" style={resizeLine} />}
    </div>
  );
}

function nearEdge(pos: Float64Array, x: number): number | null {
  const i = indexAt(pos, x);
  if (Math.abs(pos[i + 1] - x) <= 5) return i;
  if (i > 0 && Math.abs(pos[i] - x) <= 5) return i - 1;
  return null;
}
