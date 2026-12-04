import { detectFormat, headersOf, parse } from "@/lib/table-data";

// 표 자료(CSV·TSV·JSON…) → 마크다운 표

export type Align = 'left' | 'center' | 'right';

// 고정폭 글꼴에서 한글·한자·전각 문자·이모지는 두 칸
function width(s: string) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    const wide =
      (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) ||
      (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6) || c >= 0x1f300;
    w += wide ? 2 : 1;
  }
  return w;
}

const cell = (v: unknown) =>
  (v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v))
    .replaceAll('|', '\\|')
    .replace(/\r?\n/g, '<br>');

export function toMarkdown(input: string, align: Align, pad: boolean) {
  const rows = parse(input, detectFormat(input), true);
  if (!rows.length) throw new Error('행이 없어요..');
  const keys = headersOf(rows);
  const table = [keys.map(cell), ...rows.map((r) => keys.map((k) => cell(r[k])))];
  const widths = keys.map((_, i) => (pad ? Math.max(3, ...table.map((r) => width(r[i]))) : 3));
  const fit = (s: string, w: number) => {
    if (!pad) return s;
    const space = w - width(s);
    if (align === 'right') return ' '.repeat(space) + s;
    if (align === 'center') return ' '.repeat(Math.floor(space / 2)) + s + ' '.repeat(Math.ceil(space / 2));
    return s + ' '.repeat(space);
  };
  const line = (r: string[]) => `| ${r.map((s, i) => fit(s, widths[i])).join(' | ')} |`;
  const rule = widths.map((w) => {
    const dash = '-'.repeat(w - (align === 'left' ? 0 : align === 'right' ? 1 : 2));
    return align === 'center' ? `:${dash}:` : align === 'right' ? `${dash}:` : dash;
  });
  return [line(table[0]), `| ${rule.join(' | ')} |`, ...table.slice(1).map(line)].join('\n');
}
