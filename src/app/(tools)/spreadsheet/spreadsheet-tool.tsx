"use client";

import { Download, FolderOpen, Plus, Redo2, Search, Undo2 } from "lucide-react";
import { type ClipboardEvent, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FileButton } from "@/components/kit/file-button";
import { Pick } from "@/components/kit/pick";
import { ConfirmDialog } from "@/components/modal";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";
import { computeAll, shownValue } from "./calc";
import { DocsDialog, FindDialog, Menu, moreButton, NameDialog } from "./dialogs";
import { type DocMeta, docs } from "./docs";
import { applyStyle, cellFromInput, type Clip, clearRange, copyRange, deleteLines, fill, insertLines, paste, renameSheet, replaceSheet, sortRange, stats } from "./edit";
import { editText, formatValue } from "./format";
import Grid, { type Editing, type Selection, selRange } from "./grid";
import { amend, canRedo, canUndo, commit, fresh, redo, undo } from "./history";
import { addr, newSheet, newWorkbook, type NumFmt, type Sheet, setCells, type Style, uniqueSheetName, usedRange, type Workbook } from "./model";
import { readFile, toCsv, writeXlsx } from "./xlsx";

// 표 계산기 — 통합 문서(Workbook) 하나를 되돌리기 기록으로 들고, 계산은 computeAll(수식 전부), 화면은 Grid(가상 스크롤)
// 보관은 이 브라우저(IndexedDB). 칸을 고치고 0.8초 쉬면 자동 저장(처음 고칠 때 문서가 만들어진다)

const SAVE_DELAY_MS = 800;
const NUMFMTS: { value: NumFmt; label: string }[] = [
  { value: "g", label: "일반" }, { value: "n0", label: "1,000" }, { value: "n2", label: "1,000.00" }, { value: "p", label: "%" }, { value: "krw", label: "₩" }, { value: "date", label: "날짜" }, { value: "text", label: "글자" },
];
const FUNCTION_HINT = "SUM AVERAGE MIN MAX COUNT COUNTA COUNTIF SUMIF IF IFERROR AND OR NOT ROUND ROUNDUP ROUNDDOWN ABS INT MOD POWER SQRT LEN LEFT RIGHT MID UPPER LOWER TRIM CONCAT TEXT TODAY NOW DATE YEAR MONTH DAY VLOOKUP";
const FILE_ACCEPT = ".xlsx,.xlsm,.xls,.ods,.csv,.tsv,.txt";
const ORIGIN: Selection = { r: 0, c: 0, r2: 0, c2: 0 };
// 이름을 안 바꾼 새 문서는 날짜를 붙여 만든다 — 목록이 '문서'투성이가 되지 않게
const datedName = () => {
  const d = new Date();
  return `문서 ${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

export function SpreadsheetTool() {
  const [hist, setHist] = useState(() => fresh(newWorkbook()));
  const wb = hist.present;
  const sheet = wb.sheets[wb.active];
  const computed = useMemo(() => computeAll(wb), [wb]);
  const [selection, setSelection] = useState<Selection>(ORIGIN);
  const [editing, setEditing] = useState<(Editing & { inBar?: boolean }) | null>(null);
  const [doc, setDoc] = useState<DocMeta | null>(null);
  const [docName, setDocName] = useState("문서");
  const [dialog, setDialog] = useState<"docs" | "find" | "rename" | "renameSheet" | "deleteSheet" | null>(null);
  const [docsKey, setDocsKey] = useState(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const clip = useRef<Clip | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve());

  const range = selRange(selection);
  const activeAddr = addr(selection.r, selection.c);
  const activeCell = sheet.cells[activeAddr];
  const shownAt = (a: string) => formatValue(shownValue(sheet, computed, a), sheet.cells[a]?.s?.nf);

  // ── 보관 ──
  const latest = useRef({ wb, doc, docName });
  useEffect(() => {
    latest.current = { wb, doc, docName };
  });

  const flush = () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    const { wb: w, doc: d, docName: name } = latest.current;
    dirty.current = false;
    chain.current = chain.current.then(async () => {
      setSaveState("saving");
      try {
        const named = !d && name === "문서" ? datedName() : name;
        const meta = d ? await docs.save(d.id, w) : await docs.create(named, w);
        if (!d) {
          if (named !== name) setDocName(named);
          setDoc(meta);
          setDocsKey((k) => k + 1);
        }
        setSaveState(dirty.current ? "idle" : "saved");
      } catch (e) {
        dirty.current = true;
        setSaveState("error");
        toast((e as Error).message, "danger");
      }
    });
  };
  const flushOnLeave = useEffectEvent(flush);

  const markDirty = () => {
    dirty.current = true;
    setSaveState("idle");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  const change = (next: Workbook, mode: "commit" | "amend" = "commit") => {
    setHist((h) => (mode === "commit" ? commit(h, next) : amend(h, next)));
    markDirty();
  };
  const updateSheet = (s: Sheet) => change(replaceSheet(wb, s));

  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flushOnLeave();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);
  useLayoutEffect(() => () => flushOnLeave(), []); // 화면을 떠날 때 저장

  // ── 편집 ──
  function startEdit(r: number, c: number, text: string, byTyping: boolean, inBar = false) {
    setSelection({ r, c, r2: r, c2: c });
    setEditing({ r, c, text, byTyping, inBar });
  }

  function commitEdit(move: "down" | "right" | "up" | "left" | "stay") {
    if (!editing) return;
    const a = addr(editing.r, editing.c);
    const prev = sheet.cells[a];
    const next = cellFromInput(editing.text, prev);
    if (JSON.stringify(next) !== JSON.stringify(prev ?? null)) updateSheet(setCells(sheet, { [a]: next }));
    setEditing(null);
    const d = { down: [1, 0], up: [-1, 0], right: [0, 1], left: [0, -1], stay: [0, 0] }[move];
    const r = Math.min(sheet.rows - 1, Math.max(0, editing.r + d[0]));
    const c = Math.min(sheet.cols - 1, Math.max(0, editing.c + d[1]));
    setSelection({ r, c, r2: r, c2: c });
  }

  // ── 서식 ──
  const toggleStyle = (key: "b" | "i" | "u" | "s") => {
    const on = !!activeCell?.s?.[key];
    updateSheet(applyStyle(sheet, range, (s) => {
      const n: Style = { ...s };
      if (on) delete n[key];
      else n[key] = 1;
      return n;
    }));
  };
  const setStyle = (patch: Partial<Style>) => updateSheet(applyStyle(sheet, range, patch));

  // ── 행·열 ──
  const lines = (axis: "row" | "col", how: "before" | "after" | "delete") => {
    const [a1, a2] = axis === "row" ? [range.r1, range.r2] : [range.c1, range.c2];
    const n = a2 - a1 + 1;
    if (how === "delete") {
      change(deleteLines(wb, sheet, axis, a1, n));
      const r = Math.max(0, axis === "row" ? Math.min(a1, sheet.rows - n - 1) : selection.r);
      const c = Math.max(0, axis === "col" ? Math.min(a1, sheet.cols - n - 1) : selection.c);
      setSelection({ r, c, r2: r, c2: c });
    } else change(insertLines(wb, sheet, axis, how === "before" ? a1 : a2 + 1, n));
  };

  // ── 정렬: 범위를 골랐으면 그 범위, 한 칸이면 쓰는 칸 전체(첫 줄은 머리글로 둔다) ──
  function sort(asc: boolean) {
    let g = range;
    if (range.r1 === range.r2 && range.c1 === range.c2) {
      const used = usedRange(sheet);
      if (!used || used.r2 === used.r1) return toast("정렬할 줄이 없어요..", "warning");
      g = { ...used, r1: used.r1 + 1 };
    }
    updateSheet(sortRange(sheet, g, selection.c, asc, (r, c) => shownValue(sheet, computed, addr(r, c))));
    setSelection({ r: g.r1, c: g.c1, r2: g.r2, c2: g.c2 });
  }

  // ── 복사·붙여넣기 (격자에 포커스가 있을 때만 — 편집 칸·입력줄은 브라우저 기본) ──
  const inField = (e: ClipboardEvent) => !!editing || !!(e.target as HTMLElement).closest("input, textarea");
  function onCopy(e: ClipboardEvent) {
    if (inField(e)) return;
    e.preventDefault();
    const c = copyRange(sheet, range, shownAt);
    clip.current = c;
    e.clipboardData.setData("text/plain", c.text);
  }
  function onCut(e: ClipboardEvent) {
    if (inField(e)) return;
    onCopy(e);
    updateSheet(clearRange(sheet, range, "all"));
  }
  function onPaste(e: ClipboardEvent) {
    if (inField(e)) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    e.preventDefault();
    const { sheet: s2, range: g } = paste(sheet, { r: range.r1, c: range.c1 }, clip.current, text);
    updateSheet(s2);
    setSelection({ r: g.r1, c: g.c1, r2: g.r2, c2: g.c2 });
  }

  // ── 시트 탭 ──
  function addSheet() {
    const s = newSheet(uniqueSheetName(wb, `Sheet${wb.sheets.length + 1}`));
    change({ sheets: [...wb.sheets, s], active: wb.sheets.length });
    setSelection(ORIGIN);
  }
  function switchSheet(i: number) {
    if (i === wb.active) return;
    if (editing) commitEdit("stay");
    change({ ...wb, active: i }, "amend");
    setSelection(ORIGIN);
  }
  function moveSheet(dir: -1 | 1) {
    const j = wb.active + dir;
    if (j < 0 || j >= wb.sheets.length) return;
    const sheets = [...wb.sheets];
    [sheets[wb.active], sheets[j]] = [sheets[j], sheets[wb.active]];
    change({ sheets, active: j });
  }

  // ── 파일·문서 ──
  function reset(next: Workbook, meta: DocMeta | null, name: string) {
    setHist(fresh(next));
    setDoc(meta);
    setDocName(name);
    setSelection(ORIGIN);
    setEditing(null);
  }

  async function openFile(file: File | undefined) {
    if (!file || busy) return;
    if (!/\.(xlsx|xlsm|xls|ods|csv|tsv|txt)$/i.test(file.name)) return toast("xlsx·xls·ods·csv·tsv 파일만 열 수 있어요..", "warning");
    if (file.size > 20 * 1024 * 1024) return toast("20MB 이하 파일만 열 수 있어요..", "warning");
    setBusy(true);
    flush();
    let next: Workbook;
    try {
      next = await readFile(file);
    } catch {
      setBusy(false);
      return toast("파일을 읽지 못했어요..", "danger");
    }
    const name = file.name.replace(/\.[^.]+$/, "") || "문서";
    reset(next, null, name);
    try {
      setDoc(await docs.create(name, next));
      setDocsKey((k) => k + 1);
      setSaveState("saved");
    } catch (e) {
      // 연 문서는 그대로 두고 저장만 못 한 것 — 고치면 다시 저장해 본다
      setSaveState("error");
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }

  function newDoc() {
    flush();
    reset(newWorkbook(), null, "문서");
    setSaveState("idle");
  }

  async function openDoc(id: string) {
    if (busy) return;
    setBusy(true);
    try {
      flush();
      const { meta, workbook } = await docs.load(id);
      reset({ ...workbook, active: Math.min(workbook.active, workbook.sheets.length - 1) }, meta, meta.name);
      setSaveState("saved");
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }

  async function exportXlsx() {
    try {
      download(await writeXlsx(wb, computed), `${docName}.xlsx`);
    } catch {
      toast("파일을 만들지 못했어요..", "danger");
    }
  }
  const exportCsv = () => download(new Blob(["﻿" + toCsv(sheet, computed, shownAt)], { type: "text/csv;charset=utf-8" }), `${docName}-${sheet.name}.csv`);

  const doUndo = () => { setHist(undo); markDirty(); };
  const doRedo = () => { setHist(redo); markDirty(); };

  // ── 키보드 (격자가 처리하지 않는 단축키) ──
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (dialog) return;
    const field = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "s") {
      e.preventDefault();
      return flush();
    }
    if (field || !mod) return;
    const act = { z: e.shiftKey ? doRedo : doUndo, y: doRedo, f: () => setDialog("find"), h: () => setDialog("find"), b: () => toggleStyle("b"), i: () => toggleStyle("i"), u: () => toggleStyle("u") }[k];
    if (!act) return;
    e.preventDefault();
    act();
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ── 화면 ──
  // 상태 줄 통계 — 큰 범위는 앞 2만 칸까지만
  const statValues = [];
  const maxCols = Math.min(range.c2, range.c1 + 199);
  const maxRows = Math.min(range.r2, range.r1 + Math.floor(20000 / (maxCols - range.c1 + 1)));
  for (let r = range.r1; r <= maxRows; r++) for (let c = range.c1; c <= maxCols; c++) statValues.push(shownValue(sheet, computed, addr(r, c)));
  const values = stats(statValues);
  const nameBox = range.r1 === range.r2 && range.c1 === range.c2 ? activeAddr : `${addr(range.r1, range.c1)}:${addr(range.r2, range.c2)}`;
  const barText = editing ? editing.text : editText(activeCell);
  const saveText = { idle: "", saving: "저장하고 있어요.", saved: "저장됨", error: "저장하지 못했어요.." }[saveState];
  const s = activeCell?.s;
  const fmtBtn = (key: "b" | "i" | "u" | "s", label: string, cls: string) => (
    <ToggleBtn key={key} label={label} on={!!s?.[key]} className={cls} onClick={() => toggleStyle(key)}>{key.toUpperCase()}</ToggleBtn>
  );
  const divider = <span className="mx-tight h-5 border-l" />;

  return (
    <section className="flex flex-col gap-inline">
      <div className="flex flex-wrap items-center gap-inline">
        <Button size="sm" variant="outline" disabled={busy} onClick={newDoc}><Plus aria-hidden />새로</Button>
        <FileButton accept={FILE_ACCEPT} label="열기" onFile={(f) => void openFile(f)} />
        <Button size="sm" variant="outline" onClick={() => setDialog("docs")}><FolderOpen aria-hidden />문서</Button>
        <Button size="icon-sm" variant="ghost" title="되돌리기 (Ctrl+Z)" aria-label="되돌리기" disabled={!canUndo(hist)} onClick={doUndo}><Undo2 aria-hidden /></Button>
        <Button size="icon-sm" variant="ghost" title="다시 하기 (Ctrl+Y)" aria-label="다시 하기" disabled={!canRedo(hist)} onClick={doRedo}><Redo2 aria-hidden /></Button>
        <button type="button" className="max-w-48 truncate rounded-md px-inline py-tight text-sm hover:bg-muted" title="문서 이름 바꾸기" onClick={() => setDialog("rename")}>{docName}</button>
        <div className="ml-auto flex items-center gap-inline">
          <Button size="icon-sm" variant="ghost" title="찾기·바꾸기 (Ctrl+F)" aria-label="찾기·바꾸기" onClick={() => setDialog("find")}><Search aria-hidden /></Button>
          <Menu
            trigger={<Button size="sm" variant="ghost"><Download aria-hidden />저장</Button>}
            items={[{ label: "xlsx 로 저장", onSelect: () => void exportXlsx() }, { label: `CSV 로 저장 (${sheet.name})`, onSelect: exportCsv }]}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-tight">
        {fmtBtn("b", "굵게 (Ctrl+B)", "font-bold")}
        {fmtBtn("i", "기울임 (Ctrl+I)", "italic")}
        {fmtBtn("u", "밑줄 (Ctrl+U)", "underline")}
        {fmtBtn("s", "취소선", "line-through")}
        {divider}
        {(["l", "c", "r"] as const).map((a) => (
          <ToggleBtn key={a} label={{ l: "왼쪽 맞춤", c: "가운데 맞춤", r: "오른쪽 맞춤" }[a]} on={s?.a === a} onClick={() => setStyle({ a: s?.a === a ? undefined : a })}>
            {{ l: "왼", c: "중", r: "오" }[a]}
          </ToggleBtn>
        ))}
        <ToggleBtn label="줄바꿈" on={!!s?.w} onClick={() => setStyle({ w: s?.w ? undefined : 1 })}>↵</ToggleBtn>
        {divider}
        <label className="flex items-center gap-tight text-xs" title="글자색">
          글자
          <input type="color" aria-label="글자색" className="h-7 w-8 cursor-pointer rounded border bg-transparent p-0.5" value={s?.fc ?? "#111827"} onChange={(e) => setStyle({ fc: e.target.value })} />
        </label>
        <label className="flex items-center gap-tight text-xs" title="배경색">
          배경
          <input type="color" aria-label="배경색" className="h-7 w-8 cursor-pointer rounded border bg-transparent p-0.5" value={s?.bg ?? "#ffffff"} onChange={(e) => setStyle({ bg: e.target.value })} />
        </label>
        <Button size="sm" variant="ghost" onClick={() => setStyle({ fc: undefined, bg: undefined })}>색 지우기</Button>
        {divider}
        <Pick aria-label="숫자 형식" className="w-28" options={NUMFMTS} value={s?.nf ?? "g"} onChange={(v) => setStyle({ nf: v === "g" ? undefined : v })} />
        {divider}
        <Menu trigger={<Button size="sm" variant="ghost">행·열</Button>} items={[
          { label: "위에 행 넣기", onSelect: () => lines("row", "before") }, { label: "아래에 행 넣기", onSelect: () => lines("row", "after") },
          { label: "왼쪽에 열 넣기", onSelect: () => lines("col", "before") }, { label: "오른쪽에 열 넣기", onSelect: () => lines("col", "after") },
          { label: "행 삭제", danger: true, onSelect: () => lines("row", "delete") }, { label: "열 삭제", danger: true, onSelect: () => lines("col", "delete") },
        ]} />
        <Button size="sm" variant="ghost" title="이 열 기준 오름차순" onClick={() => sort(true)}>정렬 ↑</Button>
        <Button size="sm" variant="ghost" title="이 열 기준 내림차순" onClick={() => sort(false)}>정렬 ↓</Button>
      </div>

      <div className="flex items-center gap-inline">
        <Input readOnly aria-label="선택한 칸" className="h-8 w-24 shrink-0 text-center font-mono" value={nameBox} />
        <span className="text-xs text-muted-foreground italic">fx</span>
        <Input
          aria-label="수식 입력줄"
          className="h-8 font-mono"
          value={barText}
          placeholder={FUNCTION_HINT}
          onChange={(e) => (editing ? setEditing({ ...editing, text: e.target.value }) : startEdit(selection.r, selection.c, e.target.value, false, true))}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return; // 한글 조합 중 Enter·Tab 은 글자 확정
            if (e.key === "Enter") { e.preventDefault(); commitEdit("down"); }
            else if (e.key === "Escape") { e.preventDefault(); setEditing(null); }
            else if (e.key === "Tab") { e.preventDefault(); commitEdit("right"); }
          }}
        />
      </div>

      <div
        className={cn("relative h-[calc(100dvh-22rem)] min-h-72 rounded-md", dragOver && "ring-2 ring-primary-text")}
        onCopy={onCopy}
        onCut={onCut}
        onPaste={onPaste}
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); void openFile(e.dataTransfer.files[0]); }}
      >
        <Grid
          sheet={sheet}
          computed={computed[sheet.id] ?? {}}
          selection={selection}
          onSelect={setSelection}
          editing={editing?.inBar ? null : editing}
          onEditStart={startEdit}
          onEditChange={(text) => editing && setEditing({ ...editing, text })}
          onEditCommit={commitEdit}
          onEditCancel={() => setEditing(null)}
          onResize={(axis, index, size) => updateSheet(axis === "col" ? { ...sheet, colW: { ...sheet.colW, [index]: size } } : { ...sheet, rowH: { ...sheet.rowH, [index]: size } })}
          onFill={(source, target) => updateSheet(fill(sheet, source, target))}
          onDelete={() => updateSheet(clearRange(sheet, range, "values"))}
        />
        {busy && <div className="absolute inset-0 flex items-center justify-center bg-background/60"><Spinner /></div>}
      </div>

      <div className="flex flex-wrap items-center gap-tight text-xs">
        <div className="flex max-w-full items-center gap-tight overflow-x-auto">
          {wb.sheets.map((sh, i) => (
            <button
              key={sh.id}
              type="button"
              aria-pressed={i === wb.active}
              className="h-7 shrink-0 rounded-md border px-inline hover:bg-muted aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-primary-text"
              onClick={() => switchSheet(i)}
              onDoubleClick={() => setDialog("renameSheet")}
            >
              {sh.name}
            </button>
          ))}
          <Button size="icon-sm" variant="ghost" title="시트 추가" aria-label="시트 추가" onClick={addSheet}><Plus aria-hidden /></Button>
          <Menu trigger={moreButton("시트 메뉴")} items={[
            { label: "이름 바꾸기", onSelect: () => setDialog("renameSheet") },
            { label: "왼쪽으로", onSelect: () => moveSheet(-1) }, { label: "오른쪽으로", onSelect: () => moveSheet(1) },
            { label: "시트 삭제", danger: true, onSelect: () => (wb.sheets.length > 1 ? setDialog("deleteSheet") : toast("마지막 시트는 지울 수 없어요..", "warning")) },
          ]} />
        </div>
        <div className="ml-auto flex items-center gap-inline text-muted-foreground">
          {values.count > 1 && (
            <span className="font-mono tabular-nums">
              {values.count}칸{values.numbers > 0 && <> · 합계 {formatValue(values.sum)} · 평균 {formatValue(Math.round((values.avg ?? 0) * 1e6) / 1e6)}</>}
            </span>
          )}
          {saveText && <span>{saveText}</span>}
        </div>
      </div>

      <DocsDialog open={dialog === "docs"} onClose={() => setDialog(null)} currentId={doc?.id ?? null} refreshKey={docsKey} onOpen={(id) => void openDoc(id)}
        onRemoved={(id) => { if (doc?.id === id) newDoc(); }} onRenamed={(id, name) => { if (doc?.id === id) setDocName(name); }} />
      <FindDialog open={dialog === "find"} onClose={() => setDialog(null)} sheet={sheet} active={selection}
        onGoto={(r, c) => setSelection({ r, c, r2: r, c2: c })}
        onReplace={(changes) => updateSheet(setCells(sheet, Object.fromEntries(changes.map(([a, text]) => [a, cellFromInput(text, sheet.cells[a])]))))} />
      <NameDialog open={dialog === "rename"} title="문서 이름 바꾸기" initial={docName} onClose={() => setDialog(null)}
        onSubmit={async (name) => {
          if (doc) {
            await docs.rename(doc.id, name);
            setDoc({ ...doc, name });
            setDocsKey((k) => k + 1);
          }
          setDocName(name);
        }} />
      <NameDialog open={dialog === "renameSheet"} title="시트 이름 바꾸기" initial={sheet.name} onClose={() => setDialog(null)}
        onSubmit={(name) => {
          if (wb.sheets.some((x) => x.id !== sheet.id && x.name.toLowerCase() === name.toLowerCase())) throw new Error("같은 이름의 시트가 있어요..");
          change(renameSheet(wb, sheet, name.slice(0, 31)));
        }} />
      <ConfirmDialog open={dialog === "deleteSheet"} title="시트 삭제" onClose={() => setDialog(null)}
        onConfirm={() => {
          const sheets = wb.sheets.filter((x) => x.id !== sheet.id);
          change({ sheets, active: Math.min(wb.active, sheets.length - 1) });
          setSelection(ORIGIN);
        }}>
        &quot;{sheet.name}&quot; 시트를 지울까요? 이 시트를 가리키는 수식은 #REF! 가 돼요.
      </ConfirmDialog>
    </section>
  );
}

function ToggleBtn({ label, on, className, onClick, children }: { label: string; on: boolean; className?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button size="icon-sm" variant="ghost" title={label} aria-label={label} aria-pressed={on} onClick={onClick}
      className={cn("aria-pressed:bg-primary-soft aria-pressed:text-primary-text", className)}>
      {children}
    </Button>
  );
}
