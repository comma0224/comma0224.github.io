"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { FileButton } from "@/components/kit/file-button";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { num } from "@/lib/format";
import { cellText, detectFormat, type Format, FORMAT_LABELS, FORMATS, headersOf, parse, type Row, toXlsx, write } from "@/lib/table-data";

const PREVIEW_ROWS = 50;
const SAMPLE = "name,email,role\n김콤마,kim@example.com,admin\n이도구,lee@example.com,member";
const SHEETS = ["xlsx", "xls", "ods"];
const EXTENSIONS: Record<string, Format> = { json: "json", csv: "csv", tsv: "tsv", txt: "tsv", xml: "xml", yaml: "yaml", yml: "yaml" };
const OUT = FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }));

// 엑셀 시트 → CSV(SheetJS 는 시트 파일을 열 때만 불러온다)
type Workbook = { names: string[]; toCsv: (name: string) => string };
async function readWorkbook(file: File): Promise<Workbook> {
  const XLSX = await import("xlsx");
  const book = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  return { names: book.SheetNames, toCsv: (name) => XLSX.utils.sheet_to_csv(book.Sheets[name], { blankrows: false }) };
}

type Result = { rows: Row[]; output: string; source: Format } | { error: string; source: Format } | null;

export function DataTool() {
  const [input, setInput] = useState("");
  const [from, setFrom] = useState<Format | "auto">("auto");
  const [to, setTo] = useState<Format>("json");
  const [header, setHeader] = useState(true);
  const [name, setName] = useState("data");
  const [book, setBook] = useState<Workbook | null>(null);
  const [sheet, setSheet] = useState("");
  const text = useDeferredValue(input);

  const result = useMemo((): Result => {
    if (!text.trim()) return null;
    const source = from === "auto" ? detectFormat(text) : from;
    try {
      const rows = parse(text, source, header);
      return { rows, output: write(rows, to), source };
    } catch (e) {
      return { error: (e as Error).message, source };
    }
  }, [text, from, to, header]);
  const ok = result && "rows" in result ? result : null;
  const keys = ok ? headersOf(ok.rows) : [];

  const pickSheet = (opened: Workbook, n: string) => {
    setSheet(n);
    setInput(opened.toCsv(n));
    setFrom("csv");
  };

  async function openFile(file: File | undefined) {
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    setName(file.name.replace(/\.[^.]+$/, "") || "data");
    if (SHEETS.includes(ext)) {
      try {
        const opened = await readWorkbook(file);
        setBook(opened.names.length > 1 ? opened : null);
        pickSheet(opened, opened.names[0]);
      } catch {
        toast("엑셀 파일을 읽지 못했어요..", "danger");
      }
      return;
    }
    setBook(null);
    setInput(await file.text());
    setFrom(EXTENSIONS[ext] ?? "auto");
  }

  const fromOptions = [{ value: "auto" as const, label: from === "auto" && result ? `자동 ${FORMAT_LABELS[result.source]}` : "자동" }, ...OUT];

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section
          title="입력"
          action={
            <div className="flex gap-tight">
              <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>예시</Button>
              <FileButton accept=".json,.csv,.tsv,.txt,.xml,.yaml,.yml,.xlsx,.xls,.ods" onFile={(f) => void openFile(f)} />
            </div>
          }
        >
          <Textarea aria-label="입력" rows={12} spellCheck={false} className="font-mono" value={input} onChange={(e) => setInput(e.target.value)} />
          <div className="flex flex-wrap items-center gap-x-group gap-y-inline">
            <Pick aria-label="입력 형식" options={fromOptions} value={from} onChange={setFrom} className="w-32" />
            <Check checked={header} onChange={setHeader}>첫 줄은 제목</Check>
            {book && <Pick aria-label="시트" options={book.names.map((n) => ({ value: n, label: n }))} value={sheet} onChange={(n) => pickSheet(book, n)} className="w-36" />}
          </div>
        </Section>

        <Section title="결과" action={<CopyButton text={ok?.output ?? ""} />}>
          <Segmented label="결과 형식" options={OUT} value={to} onChange={setTo} />
          <Textarea aria-label="결과" rows={10} readOnly spellCheck={false} className="font-mono" value={ok?.output ?? ""} />
          {result && "error" in result && <p className="text-sm text-danger">{result.error}</p>}
          <div className="flex flex-wrap gap-inline">
            <Button size="sm" variant="outline" disabled={!ok} onClick={() => ok && download(ok.output, `${name}.${to}`)}>{FORMAT_LABELS[to]} 저장</Button>
            <Button size="sm" variant="outline" disabled={!ok?.rows.length} onClick={() => ok && download(toXlsx(ok.rows), `${name}.xlsx`)}>엑셀 저장</Button>
          </div>
        </Section>
      </Columns>

      {ok && ok.rows.length > 0 && (
        <Section title={`미리보기 · ${num(ok.rows.length)}행 × ${keys.length}열`}>
          <div className="max-h-96 overflow-auto rounded-md border">
            <table className="text-sm">
              <thead className="sticky top-0 bg-background">
                <tr>{keys.map((k) => <th key={k} className="border-b px-inline py-tight text-left font-medium whitespace-nowrap">{k}</th>)}</tr>
              </thead>
              <tbody>
                {ok.rows.slice(0, PREVIEW_ROWS).map((row, i) => (
                  <tr key={i} className="border-b last:border-0">
                    {keys.map((k) => <td key={k} className="max-w-xs truncate px-inline py-tight">{cellText(row[k])}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </div>
  );
}
