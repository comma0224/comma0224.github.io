// SQL CREATE TABLE → Mermaid erDiagram (MySQL·MariaDB·PostgreSQL·SQLite 의 흔한 문법)

interface Column {
  name: string;
  type: string;
  pk: boolean;
  fk: boolean;
  unique: boolean;
  comment: string;
}

interface Table {
  name: string;
  columns: Column[];
  comment: string;
}

interface Relation {
  from: string; // 참조하는 테이블(자식)
  to: string; // 참조되는 테이블(부모)
  column: string;
  oneToOne: boolean;
}

const unquote = (name: string) => name.trim().replace(/^[`"[]|[`"\]]$/g, '').split('.').pop()!.replace(/^[`"[]|[`"\]]$/g, '');
const names = (list: string) => list.split(',').map(unquote);

// 괄호 밖 쉼표로 나누기
function splitTop(body: string) {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(body.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(body.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

// 짝이 맞는 닫는 괄호 위치
function closing(text: string, open: number) {
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i;
  }
  return -1;
}

const commentOf = (text: string) => /\bCOMMENT\s+'((?:[^']|'')*)'/i.exec(text)?.[1].replace(/''/g, "'") ?? '';

// 주석(-- # /* */) 지우기 — 따옴표 안(COMMENT '태그 #1' 등)은 그대로
function stripComments(sql: string) {
  let out = '';
  let quote = '';
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '#' || (c === '-' && sql[i + 1] === '-')) {
      while (i < sql.length && sql[i] !== '\n') i++;
    } else if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end < 0 ? sql.length : end + 1;
      continue;
    }
    out += sql[i] ?? '';
  }
  return out;
}

export function parseSql(sql: string) {
  const text = stripComments(sql);
  const tables: Table[] = [];
  const relations: Relation[] = [];
  const create = /CREATE\s+(?:TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([`"[\]\w.]+)\s*\(/gi;
  for (let m = create.exec(text); m; m = create.exec(text)) {
    const open = m.index + m[0].length - 1;
    const close = closing(text, open);
    if (close < 0) continue;
    const name = unquote(m[1]);
    const table: Table = { name, columns: [], comment: commentOf(text.slice(close, text.indexOf(';', close) >>> 0)) };
    const pks = new Set<string>();
    const uniques = new Set<string>();
    const fks: { columns: string[]; to: string }[] = [];
    for (const part of splitTop(text.slice(open + 1, close))) {
      const constraint = part.replace(/^CONSTRAINT\s+[`"[\]\w]+\s+/i, '');
      let c: RegExpExecArray | null;
      if ((c = /^PRIMARY\s+KEY\s*\(([^)]*)\)/i.exec(constraint))) names(c[1]).forEach((n) => pks.add(n));
      else if ((c = /^FOREIGN\s+KEY\s*(?:[`"\w]+\s*)?\(([^)]*)\)\s*REFERENCES\s+([`"[\]\w.]+)/i.exec(constraint))) fks.push({ columns: names(c[1]), to: unquote(c[2]) });
      else if ((c = /^UNIQUE(?:\s+(?:KEY|INDEX))?\s*(?:[`"\w]+\s*)?\(([^)]*)\)/i.exec(constraint))) {
        const cols = names(c[1]);
        if (cols.length === 1) uniques.add(cols[0]);
      } else if (/^(KEY|INDEX|FULLTEXT|SPATIAL|CHECK|EXCLUDE)\b/i.test(constraint)) continue;
      else if ((c = /^([`"[\]\w]+)\s+([A-Za-z][\w ]*?(?:\([^)]*\))?)(?=\s|$)/.exec(part))) {
        const column = unquote(c[1]);
        const rest = part.slice(c[0].length);
        if (/\bPRIMARY\s+KEY\b/i.test(rest)) pks.add(column);
        if (/\bUNIQUE\b/i.test(rest)) uniques.add(column);
        const ref = /\bREFERENCES\s+([`"[\]\w.]+)/i.exec(rest);
        if (ref) fks.push({ columns: [column], to: unquote(ref[1]) });
        table.columns.push({ name: column, type: c[2].trim(), pk: false, fk: false, unique: false, comment: commentOf(rest) });
      }
    }
    for (const col of table.columns) {
      col.pk = pks.has(col.name);
      col.unique = uniques.has(col.name);
      col.fk = fks.some((f) => f.columns.includes(col.name));
    }
    for (const fk of fks) {
      const single = fk.columns.length === 1 ? fk.columns[0] : '';
      relations.push({ from: name, to: fk.to, column: fk.columns.join(', '), oneToOne: !!single && (uniques.has(single) || (pks.has(single) && pks.size === 1)) });
    }
    tables.push(table);
  }
  // ALTER TABLE x ADD [CONSTRAINT n] FOREIGN KEY (c) REFERENCES y
  const alter = /ALTER\s+TABLE\s+([`"[\]\w.]+)\s+ADD\s+(?:CONSTRAINT\s+[`"[\]\w]+\s+)?FOREIGN\s+KEY\s*\(([^)]*)\)\s*REFERENCES\s+([`"[\]\w.]+)/gi;
  for (let m = alter.exec(text); m; m = alter.exec(text)) {
    const from = unquote(m[1]);
    const columns = names(m[2]);
    const table = tables.find((t) => t.name === from);
    table?.columns.forEach((c) => columns.includes(c.name) && (c.fk = true));
    relations.push({ from, to: unquote(m[3]), column: columns.join(', '), oneToOne: false });
  }
  // 같은 관계를 두 번 적은 경우(열 REFERENCES + FOREIGN KEY) 하나로
  const seen = new Set<string>();
  const unique = relations.filter((r) => {
    const key = `${r.from}\n${r.to}\n${r.column}`;
    return !seen.has(key) && !!seen.add(key);
  });
  return { tables, relations: unique };
}

// Mermaid 이름 — 글자·숫자·_ 만
const ident = (name: string) => name.replace(/[^\w]/g, '_') || '_';
// Mermaid 속성 타입 — 공백·쉼표 없는 한 단어 (decimal(10,2) → decimal(10_2))
const typeWord = (type: string) => type.toLowerCase().replace(/\s*,\s*/g, '_').replace(/\s+/g, '_').replace(/[^\w()[\]-]/g, '');
const quoted = (text: string) => `"${text.replace(/"/g, "'")}"`;

export function toMermaid({ tables, relations }: ReturnType<typeof parseSql>, withComments: boolean) {
  const lines = ['erDiagram'];
  for (const r of relations) {
    lines.push(`  ${ident(r.to)} ${r.oneToOne ? '||--o|' : '||--o{'} ${ident(r.from)} : ${quoted(r.column)}`);
  }
  for (const t of tables) {
    lines.push(`  ${ident(t.name)} {`);
    for (const c of t.columns) {
      const keys = [c.pk && 'PK', c.fk && 'FK', c.unique && !c.pk && 'UK'].filter(Boolean).join(', ');
      const comment = withComments && c.comment ? ` ${quoted(c.comment)}` : '';
      lines.push(`    ${typeWord(c.type) || 'unknown'} ${ident(c.name)}${keys ? ` ${keys}` : ''}${comment}`);
    }
    lines.push('  }');
  }
  return lines.join('\n');
}
