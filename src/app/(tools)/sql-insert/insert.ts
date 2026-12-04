import { detectFormat, headersOf, parse } from "@/lib/table-data";

export type Quote = "none" | "`" | '"';

export interface InsertOptions {
  table: string;
  quote: Quote;
  /** 한 문장에 여러 행 */
  multi: boolean;
  nullEmpty: boolean;
  bareNumber: boolean;
}

// 0 으로 시작하는 '010…' 같은 값은 글자로 둔다
const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?$/;

function sqlValue(v: unknown, o: InsertOptions) {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  const text = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (o.nullEmpty && text === "") return "NULL";
  if (o.bareNumber && NUMBER.test(text)) return text;
  return `'${text.replaceAll("'", "''")}'`;
}

export function toInsert(input: string, o: InsertOptions) {
  const rows = parse(input, detectFormat(input));
  if (!rows.length) throw new Error("행이 없어요..");
  const keys = headersOf(rows);
  const name = (s: string) => (o.quote === "none" ? s : o.quote + s.replaceAll(o.quote, o.quote + o.quote) + o.quote);
  const head = `INSERT INTO ${name(o.table.trim() || "table_name")} (${keys.map(name).join(", ")})`;
  const values = rows.map((r) => `(${keys.map((k) => sqlValue(r[k], o)).join(", ")})`);
  return o.multi ? `${head} VALUES\n  ${values.join(",\n  ")};` : values.map((v) => `${head} VALUES ${v};`).join("\n");
}
