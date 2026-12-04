// 표 모양 자료(행 목록) ↔ JSON·CSV·TSV·XML·YAML(평평한 목록), XLSX 내보내기 — 데이터 변환기·SQL INSERT 가 같이 쓴다
// 모든 형식을 행 목록(Row[])으로 읽은 뒤 원하는 형식으로 다시 쓴다

import { zip } from "./zip";

export type Format = "json" | "csv" | "tsv" | "xml" | "yaml";
export type Row = Record<string, unknown>;

export const FORMAT_LABELS: Record<Format, string> = { json: "JSON", csv: "CSV", tsv: "TSV", xml: "XML", yaml: "YAML" };
export const FORMATS = Object.keys(FORMAT_LABELS) as Format[];

const fail = (message: string): never => {
  throw new Error(message);
};

export const cellText = (v: unknown) => (v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));

export function headersOf(rows: Row[]) {
  const set = new Set<string>();
  for (const row of rows) for (const k of Object.keys(row)) set.add(k);
  return [...set];
}

export function detectFormat(input: string): Format {
  const text = input.trim();
  if (/^[[{]/.test(text)) return "json";
  if (text.startsWith("<")) return "xml";
  const first = text.split(/\r?\n/, 1)[0];
  if (first.includes("\t")) return "tsv";
  if (/^(- )?[^,\s][^,]*:\s/.test(first) || first === "-") return "yaml";
  return "csv";
}

// ── 읽기 ──
function parseJson(text: string): Row[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (e) {
    fail(`JSON 형식이 맞지 않아요.. ${(e as Error).message}`);
  }
  const list = Array.isArray(value) ? value : [value];
  return list.map((item) => (item && typeof item === "object" && !Array.isArray(item) ? (item as Row) : { value: item }));
}

function parseDelimited(text: string, delimiter: string, header: boolean): Row[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => { row.push(cell); cell = ""; };
  const endRow = () => { endCell(); rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === delimiter) endCell();
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else cell += c;
  }
  endRow();
  const filled = rows.filter((r) => r.some((v) => v.trim()));
  if (!filled.length) return [];
  const width = Math.max(...filled.map((r) => r.length));
  // 제목이 겹치면 뒤엣것에 번호 — 같은 열쇠로 덮여 열이 사라지지 않게
  const seen = new Map<string, number>();
  const keys = Array.from({ length: width }, (_, i) => {
    const k = (header && filled[0][i]?.trim()) || `column${i + 1}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return n > 1 ? `${k}_${n}` : k;
  });
  return (header ? filled.slice(1) : filled).map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}

function parseXml(text: string): Row[] {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.querySelector("parsererror")) fail("XML 형식이 맞지 않아요..");
  const root = doc.documentElement;
  const items = root.children.length ? [...root.children] : [root];
  return items.map((item) =>
    item.children.length
      ? Object.fromEntries([...item.children].map((child) => [child.nodeName, child.textContent ?? ""]))
      : { [item.nodeName]: item.textContent ?? "" },
  );
}

// "..." 는 JSON 문자열(줄바꿈 등 이스케이프 포함), '...' 는 따옴표만 벗긴다
function yamlValue(v: string) {
  if (v.startsWith('"')) {
    try {
      return JSON.parse(v) as string;
    } catch {}
  }
  return v.replace(/^'(.*)'$/, "$1");
}

function parseYaml(text: string): Row[] {
  const rows: Row[] = [];
  let current: Row | null = null;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.replace(/\s+#.*$/, "").trim();
    if (!line) continue;
    if (line.startsWith("-")) {
      if (current) rows.push(current);
      current = {};
      line = line.slice(1).trim();
      if (!line) continue;
    }
    const at = line.indexOf(":");
    if (at < 1) fail(`YAML 형식이 맞지 않아요.. '키: 값' 이 아닌 줄: ${raw.trim()}`);
    current ??= {};
    current[line.slice(0, at).trim()] = yamlValue(line.slice(at + 1).trim());
  }
  if (current) rows.push(current);
  return rows;
}

export function parse(text: string, format: Format, header = true): Row[] {
  if (format === "json") return parseJson(text);
  if (format === "csv") return parseDelimited(text, ",", header);
  if (format === "tsv") return parseDelimited(text, "\t", header);
  if (format === "xml") return parseXml(text);
  return parseYaml(text);
}

// ── 쓰기 ──
const escapeXml = (v: unknown) =>
  cellText(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const xmlName = (name: string) => {
  const safe = name.trim().replace(/[^\w.-]/g, "_") || "value";
  return /^[A-Za-z_]/.test(safe) ? safe : `_${safe}`;
};

function writeDelimited(rows: Row[], delimiter: string) {
  const keys = headersOf(rows);
  const quote = (v: unknown) => {
    const t = cellText(v);
    return /["\r\n]/.test(t) || t.includes(delimiter) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(quote).join(delimiter)).join("\n");
}

function writeYaml(rows: Row[]) {
  const value = (v: unknown) => {
    const t = cellText(v);
    return t === "" || /^[\s'"{[\]#&*!|>%@`-]|[:#]\s|\s$|[\r\n]/.test(t) ? JSON.stringify(t) : t;
  };
  const key = (k: string) => (/^[\w.-]+$/.test(k) ? k : JSON.stringify(k));
  return rows.map((r) => Object.entries(r).map(([k, v], i) => `${i ? "  " : "- "}${key(k)}: ${value(v)}`).join("\n")).join("\n");
}

export function write(rows: Row[], format: Format) {
  if (format === "json") return JSON.stringify(rows, null, 2);
  if (format === "csv") return writeDelimited(rows, ",");
  if (format === "tsv") return writeDelimited(rows, "\t");
  if (format === "yaml") return writeYaml(rows);
  const items = rows
    .map((r) => `  <item>\n${Object.entries(r).map(([k, v]) => `    <${xmlName(k)}>${escapeXml(v)}</${xmlName(k)}>`).join("\n")}\n  </item>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<items>\n${items}\n</items>`;
}

// ── XLSX(압축 없는 zip 에 시트 하나) — 내보내기는 라이브러리 없이 ──
export function toXlsx(rows: Row[]) {
  const keys = headersOf(rows);
  const col = (i: number): string => (i < 26 ? "" : col(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));
  const sheet = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
    .map((r, y) => `<row r="${y + 1}">${r.map((v, x) => `<c r="${col(x)}${y + 1}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(v)}</t></is></c>`).join("")}</row>`)
    .join("");
  const NS = "http://schemas.openxmlformats.org";
  const XML = '<?xml version="1.0" encoding="UTF-8"?>';
  return zip([
    ["[Content_Types].xml", `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ["_rels/.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetData>${sheet}</sheetData></worksheet>`],
  ], "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
