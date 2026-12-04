import { pad2 } from '@/lib/format';
// 수식 — 직접 만든 해석기. 토큰 → 식 나무 → 계산. 라이브러리 없음
// 지원: 숫자·글자·TRUE/FALSE, 칸·범위·절대 참조($A$1)·다른 시트(Sheet2!A1, '내 시트'!A1), + - * / ^ & % 비교, 함수 약 35개
import { colIndex, colName, MAX_COLS, MAX_ROWS, type Value } from './model';
import { dateToSerial, formatValue, serialToDate, toNumber, todaySerial } from './format';

type ErrorCode = '#NAME?' | '#VALUE!' | '#DIV/0!' | '#REF!' | '#CYCLE!' | '#N/A' | '#NUM!';
const ERROR_CODES: ReadonlySet<string> = new Set(['#NAME?', '#VALUE!', '#DIV/0!', '#REF!', '#CYCLE!', '#N/A', '#NUM!']);

class FormulaError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

// ── 토큰 ──
type Tok =
  | { t: 'num'; v: number; s: number; e: number }
  | { t: 'str'; v: string; s: number; e: number }
  | { t: 'id'; v: string; s: number; e: number }
  | { t: 'ref'; sheet: string | null; r: number; c: number; ar: boolean; ac: boolean; s: number; e: number }
  | { t: 'op'; v: string; s: number; e: number }
  | { t: 'err'; v: ErrorCode; s: number; e: number };

const REF = /^(?:'((?:[^']|'')+)'!|([A-Za-z_][A-Za-z0-9_]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![A-Za-z0-9_(])/;
const NUM = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
const ID = /^[A-Za-z_][A-Za-z0-9_.]*/;
const ERR = /^#(?:NAME\?|VALUE!|DIV\/0!|REF!|CYCLE!|N\/A|NUM!)/;
const OPS = ['<>', '<=', '>=', '+', '-', '*', '/', '^', '&', '=', '<', '>', '(', ')', ',', ':', '%', ';'];

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i++;
      continue;
    }
    const rest = src.slice(i);
    let m: RegExpExecArray | null;
    if (ch === '"') {
      let j = i + 1;
      let v = '';
      while (j < src.length) {
        if (src[j] === '"') {
          if (src[j + 1] === '"') {
            v += '"';
            j += 2;
            continue;
          }
          break;
        }
        v += src[j++];
      }
      if (j >= src.length) throw new FormulaError('#VALUE!');
      out.push({ t: 'str', v, s: i, e: j + 1 });
      i = j + 1;
    } else if ((m = ERR.exec(rest))) {
      out.push({ t: 'err', v: m[0] as ErrorCode, s: i, e: i + m[0].length });
      i += m[0].length;
    } else if ((m = REF.exec(rest))) {
      const sheet = m[1] ? m[1].replace(/''/g, "'") : m[2] ?? null;
      const c = colIndex(m[4]);
      const r = parseInt(m[6], 10) - 1;
      if (c >= MAX_COLS || r >= MAX_ROWS || r < 0) throw new FormulaError('#REF!');
      out.push({ t: 'ref', sheet, r, c, ar: m[3] === '$', ac: m[5] === '$', s: i, e: i + m[0].length });
      i += m[0].length;
    } else if ((m = NUM.exec(rest))) {
      out.push({ t: 'num', v: Number(m[0]), s: i, e: i + m[0].length });
      i += m[0].length;
    } else if ((m = ID.exec(rest))) {
      out.push({ t: 'id', v: m[0].toUpperCase(), s: i, e: i + m[0].length });
      i += m[0].length;
    } else {
      const op = OPS.find((o) => rest.startsWith(o));
      if (!op) throw new FormulaError('#NAME?');
      out.push({ t: 'op', v: op === ';' ? ',' : op, s: i, e: i + op.length });
      i += op.length;
    }
  }
  return out;
}

// ── 식 나무 ──
type Pos = { r: number; c: number };
type Node =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'bool'; v: boolean }
  | { k: 'err'; v: ErrorCode }
  | { k: 'ref'; sheet: string | null; p: Pos }
  | { k: 'range'; sheet: string | null; a: Pos; b: Pos }
  | { k: 'call'; name: string; args: Node[] }
  | { k: 'bin'; op: string; l: Node; r: Node }
  | { k: 'neg'; e: Node }
  | { k: 'pct'; e: Node };

function parse(src: string): Node {
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  const isOp = (v: string) => {
    const t = toks[i];
    return t?.t === 'op' && t.v === v;
  };
  const expect = (v: string) => {
    if (!isOp(v)) throw new FormulaError('#NAME?');
    i++;
  };

  function primary(): Node {
    const t = peek();
    if (!t) throw new FormulaError('#NAME?');
    if (t.t === 'num') { i++; return { k: 'num', v: t.v }; }
    if (t.t === 'str') { i++; return { k: 'str', v: t.v }; }
    if (t.t === 'err') { i++; return { k: 'err', v: t.v }; }
    if (t.t === 'ref') {
      i++;
      if (isOp(':')) {
        const b = toks[i + 1];
        if (!b || b.t !== 'ref') throw new FormulaError('#NAME?');
        i += 2;
        return { k: 'range', sheet: t.sheet ?? b.sheet, a: { r: t.r, c: t.c }, b: { r: b.r, c: b.c } };
      }
      return { k: 'ref', sheet: t.sheet, p: { r: t.r, c: t.c } };
    }
    if (t.t === 'id') {
      i++;
      if (isOp('(')) {
        i++;
        const args: Node[] = [];
        if (!isOp(')')) {
          for (;;) {
            args.push(isOp(',') ? { k: 'str', v: '' } : expr());
            if (isOp(',')) { i++; continue; }
            break;
          }
        }
        expect(')');
        return { k: 'call', name: t.v, args };
      }
      if (t.v === 'TRUE') return { k: 'bool', v: true };
      if (t.v === 'FALSE') return { k: 'bool', v: false };
      throw new FormulaError('#NAME?');
    }
    if (t.t === 'op' && t.v === '(') {
      i++;
      const e = expr();
      expect(')');
      return e;
    }
    throw new FormulaError('#NAME?');
  }

  function postfix(): Node {
    let e = primary();
    while (isOp('%')) {
      i++;
      e = { k: 'pct', e };
    }
    return e;
  }

  function unary(): Node {
    if (isOp('-')) { i++; return { k: 'neg', e: unary() }; }
    if (isOp('+')) { i++; return unary(); }
    return postfix();
  }

  function power(): Node {
    let l = unary();
    while (isOp('^')) { i++; l = { k: 'bin', op: '^', l, r: unary() }; }
    return l;
  }

  function term(): Node {
    let l = power();
    while (isOp('*') || isOp('/')) {
      const op = peek()!.t === 'op' ? (peek() as { v: string }).v : '';
      i++;
      l = { k: 'bin', op, l, r: power() };
    }
    return l;
  }

  function sum(): Node {
    let l = term();
    while (isOp('+') || isOp('-')) {
      const op = (peek() as { v: string }).v;
      i++;
      l = { k: 'bin', op, l, r: term() };
    }
    return l;
  }

  function concat(): Node {
    let l = sum();
    while (isOp('&')) { i++; l = { k: 'bin', op: '&', l, r: sum() }; }
    return l;
  }

  function expr(): Node {
    let l = concat();
    while (['=', '<>', '<', '>', '<=', '>='].some(isOp)) {
      const op = (peek() as { v: string }).v;
      i++;
      l = { k: 'bin', op, l, r: concat() };
    }
    return l;
  }

  const node = expr();
  if (i < toks.length) throw new FormulaError('#NAME?');
  return node;
}

// ── 계산 ──
export interface Ctx {
  /** 칸 값 (수식 칸이면 계산 결과). sheet null = 지금 시트 */
  cell(sheet: string | null, r: number, c: number): Value;
}

type Arr = Value[][];
type Any = Value | Arr;

const isArr = (v: Any): v is Arr => Array.isArray(v);
const flat = (args: Any[]): Value[] => args.flatMap((a) => (isArr(a) ? a.flat() : [a]));
const nums = (args: Any[]) => flat(args).filter((v): v is number => typeof v === 'number');
const num = (v: Any): number => {
  if (isArr(v)) v = v[0]?.[0] ?? null;
  const n = toNumber(v);
  if (n === null) throw new FormulaError('#VALUE!');
  return n;
};
const str = (v: Any): string => (isArr(v) ? str(v[0]?.[0] ?? null) : v === null ? '' : typeof v === 'number' ? formatValue(v) : String(v === true ? 'TRUE' : v === false ? 'FALSE' : v));
const bool = (v: Any): boolean => {
  if (isArr(v)) v = v[0]?.[0] ?? null;
  if (typeof v === 'string') {
    if (/^true$/i.test(v)) return true;
    if (/^false$/i.test(v)) return false;
    throw new FormulaError('#VALUE!');
  }
  return !!v;
};

function compare(a: Value, b: Value): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' || typeof b === 'boolean') return Number(a) - Number(b);
  const sa = a === null ? '' : String(a).toLowerCase();
  const sb = b === null ? '' : String(b).toLowerCase();
  if (typeof a === 'number') return -1; // 숫자 < 글자
  if (typeof b === 'number') return 1;
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/** COUNTIF·SUMIF 조건 — ">10", "<>x", "a*" */
function criterion(c: Value): (v: Value) => boolean {
  if (typeof c === 'number' || typeof c === 'boolean' || c === null) return (v) => v !== null && compare(v, c) === 0 && typeof v === typeof c;
  const m = /^(<>|<=|>=|=|<|>)?([\s\S]*)$/.exec(c)!;
  const op = m[1] ?? '=';
  const rawRhs = m[2];
  const n = rawRhs !== '' && !Number.isNaN(Number(rawRhs)) ? Number(rawRhs) : null;
  if (op === '=' || op === '<>') {
    const re = new RegExp('^' + rawRhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
    const eq = (v: Value) => (n !== null && typeof v === 'number' ? v === n : v !== null && re.test(String(v)));
    return op === '=' ? eq : (v) => !eq(v);
  }
  return (v) => {
    const rhs: Value = n ?? rawRhs;
    if (typeof v !== typeof rhs || v === null) return false;
    const d = compare(v, rhs);
    return op === '<' ? d < 0 : op === '<=' ? d <= 0 : op === '>' ? d > 0 : d >= 0;
  };
}

const roundTo = (v: number, d: number, fn: (x: number) => number) => {
  const m = 10 ** Math.trunc(d);
  return fn(v * m) / m;
};

const FN: Record<string, (args: Any[]) => Value> = {
  SUM: (a) => nums(a).reduce((s, v) => s + v, 0),
  AVERAGE: (a) => {
    const n = nums(a);
    if (!n.length) throw new FormulaError('#DIV/0!');
    return n.reduce((s, v) => s + v, 0) / n.length;
  },
  MIN: (a) => { const n = nums(a); return n.length ? Math.min(...n) : 0; },
  MAX: (a) => { const n = nums(a); return n.length ? Math.max(...n) : 0; },
  COUNT: (a) => nums(a).length,
  COUNTA: (a) => flat(a).filter((v) => v !== null && v !== '').length,
  COUNTIF: (a) => {
    if (!isArr(a[0])) throw new FormulaError('#VALUE!');
    const ok = criterion(isArr(a[1]) ? a[1][0]?.[0] ?? null : a[1] ?? null);
    return a[0].flat().filter(ok).length;
  },
  SUMIF: (a) => {
    if (!isArr(a[0])) throw new FormulaError('#VALUE!');
    const ok = criterion(isArr(a[1]) ? a[1][0]?.[0] ?? null : a[1] ?? null);
    const range = a[0];
    const sumRange = a.length > 2 && isArr(a[2]) ? a[2] : range;
    let s = 0;
    range.forEach((row, r) => row.forEach((v, c) => {
      if (!ok(v)) return;
      const sv = sumRange[r]?.[c];
      if (typeof sv === 'number') s += sv;
    }));
    return s;
  },
  IF: (a) => {
    if (a.length < 2) throw new FormulaError('#VALUE!');
    const v = bool(a[0]) ? a[1] : a.length > 2 ? a[2] : false;
    return isArr(v) ? v[0]?.[0] ?? null : v;
  },
  IFERROR: (a) => (isArr(a[0]) ? a[0][0]?.[0] ?? null : a[0]), // 오류는 평가 단계에서 잡아 둘째 인자를 돌려준다
  AND: (a) => flat(a).filter((v) => v !== null).every(bool),
  OR: (a) => flat(a).filter((v) => v !== null).some(bool),
  NOT: (a) => !bool(a[0]),
  ROUND: (a) => roundTo(num(a[0]), a.length > 1 ? num(a[1]) : 0, Math.round),
  ROUNDUP: (a) => roundTo(num(a[0]), a.length > 1 ? num(a[1]) : 0, (x) => (x < 0 ? Math.floor(x) : Math.ceil(x))),
  ROUNDDOWN: (a) => roundTo(num(a[0]), a.length > 1 ? num(a[1]) : 0, Math.trunc),
  ABS: (a) => Math.abs(num(a[0])),
  INT: (a) => Math.floor(num(a[0])),
  MOD: (a) => {
    const d = num(a[1]);
    if (d === 0) throw new FormulaError('#DIV/0!');
    const n = num(a[0]);
    return n - d * Math.floor(n / d);
  },
  POWER: (a) => num(a[0]) ** num(a[1]),
  SQRT: (a) => {
    const n = num(a[0]);
    if (n < 0) throw new FormulaError('#NUM!');
    return Math.sqrt(n);
  },
  LEN: (a) => [...str(a[0])].length,
  LEFT: (a) => [...str(a[0])].slice(0, a.length > 1 ? num(a[1]) : 1).join(''),
  RIGHT: (a) => { const s = [...str(a[0])]; const n = a.length > 1 ? num(a[1]) : 1; return n <= 0 ? '' : s.slice(-n).join(''); },
  MID: (a) => [...str(a[0])].slice(Math.max(0, num(a[1]) - 1), Math.max(0, num(a[1]) - 1) + num(a[2])).join(''),
  UPPER: (a) => str(a[0]).toUpperCase(),
  LOWER: (a) => str(a[0]).toLowerCase(),
  TRIM: (a) => str(a[0]).trim().replace(/\s+/g, ' '),
  CONCAT: (a) => flat(a).map((v) => str(v)).join(''),
  CONCATENATE: (a) => flat(a).map((v) => str(v)).join(''),
  TEXT: (a) => textFormat(num(a[0]), str(a[1])),
  TODAY: () => todaySerial(),
  NOW: () => todaySerial() + ((Date.now() + new Date().getTimezoneOffset() * -60000) % 86_400_000) / 86_400_000,
  DATE: (a) => dateToSerial(num(a[0]), num(a[1]), num(a[2])),
  YEAR: (a) => serialToDate(num(a[0])).getUTCFullYear(),
  MONTH: (a) => serialToDate(num(a[0])).getUTCMonth() + 1,
  DAY: (a) => serialToDate(num(a[0])).getUTCDate(),
  VLOOKUP: (a) => {
    const key = isArr(a[0]) ? a[0][0]?.[0] ?? null : a[0];
    const table = a[1];
    if (!isArr(table)) throw new FormulaError('#VALUE!');
    const col = num(a[2]) - 1;
    const exact = a.length > 3 ? !bool(a[3]) : false;
    if (col < 0 || col >= (table[0]?.length ?? 0)) throw new FormulaError('#REF!');
    let found: Value[] | null = null;
    for (const row of table) {
      const d = compare(row[0], key);
      if (d === 0) { found = row; break; }
      if (!exact && d < 0) found = row; // 비슷한 값: 작거나 같은 마지막 줄 (오름차순 가정)
      else if (!exact && d > 0) break;
    }
    if (!found) throw new FormulaError('#N/A');
    return found[col] ?? null;
  },
};

function textFormat(v: number, fmt: string): string {
  const f = fmt.toLowerCase();
  if (/y|m|d/.test(f) && !/[#0]/.test(f)) {
    const d = serialToDate(v);
    return f.replace(/yyyy/, String(d.getUTCFullYear())).replace(/mm/, pad2(d.getUTCMonth() + 1)).replace(/dd/, pad2(d.getUTCDate()))
      .replace(/\bm\b/, String(d.getUTCMonth() + 1)).replace(/\bd\b/, String(d.getUTCDate()));
  }
  const pct = f.endsWith('%');
  const body = pct ? f.slice(0, -1) : f;
  const n = pct ? v * 100 : v;
  const decimals = body.includes('.') ? body.split('.')[1].replace(/[^0]/g, '').length : 0;
  const grouped = body.includes(',');
  const s = new Intl.NumberFormat(grouped ? 'ko-KR' : 'en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouped }).format(n);
  return pct ? s + '%' : s;
}

function evalNode(n: Node, ctx: Ctx): Any {
  switch (n.k) {
    case 'num': case 'str': case 'bool': return n.v;
    case 'err': throw new FormulaError(n.v);
    case 'ref': {
      // 오류 칸을 가리키면 그 오류가 그대로 번진다(엑셀과 같게) — =A1+1·=A1&"x" 가 #VALUE!·글자가 되지 않고, IFERROR(A1, …) 가 잡는다
      const v = ctx.cell(n.sheet, n.p.r, n.p.c);
      if (isError(v)) throw new FormulaError(v as ErrorCode);
      return v;
    }
    case 'range': {
      const r1 = Math.min(n.a.r, n.b.r), r2 = Math.max(n.a.r, n.b.r), c1 = Math.min(n.a.c, n.b.c), c2 = Math.max(n.a.c, n.b.c);
      if ((r2 - r1 + 1) * (c2 - c1 + 1) > 1_000_000) throw new FormulaError('#REF!');
      const out: Arr = [];
      for (let r = r1; r <= r2; r++) {
        const row: Value[] = [];
        for (let c = c1; c <= c2; c++) row.push(ctx.cell(n.sheet, r, c));
        out.push(row);
      }
      return out;
    }
    case 'neg': return -num(evalNode(n.e, ctx));
    case 'pct': return num(evalNode(n.e, ctx)) / 100;
    case 'call': {
      const fn = FN[n.name];
      if (!fn) throw new FormulaError('#NAME?');
      if (n.name === 'IFERROR') {
        try {
          return fn([evalNode(n.args[0], ctx)]);
        } catch (e) {
          if (e instanceof FormulaError && n.args.length > 1) return evalNode(n.args[1], ctx);
          throw e;
        }
      }
      if (n.name === 'IF') {
        // 고른 가지만 계산 (다른 가지의 오류는 무시)
        const cond = bool(evalNode(n.args[0], ctx));
        const branch = cond ? n.args[1] : n.args[2];
        if (!branch) return cond ? (n.args[1] ? evalNode(n.args[1], ctx) : true) : false;
        const v = evalNode(branch, ctx);
        return isArr(v) ? v[0]?.[0] ?? null : v;
      }
      return fn(n.args.map((a) => evalNode(a, ctx)));
    }
    case 'bin': {
      const l = evalNode(n.l, ctx);
      const r = evalNode(n.r, ctx);
      const scalar = (v: Any): Value => (isArr(v) ? (v.length === 1 && v[0].length === 1 ? v[0][0] : (() => { throw new FormulaError('#VALUE!'); })()) : v);
      const a = scalar(l), b = scalar(r);
      switch (n.op) {
        case '+': return num(a) + num(b);
        case '-': return num(a) - num(b);
        case '*': return num(a) * num(b);
        case '/': {
          const d = num(b);
          if (d === 0) throw new FormulaError('#DIV/0!');
          return num(a) / d;
        }
        case '^': return num(a) ** num(b);
        case '&': return str(a) + str(b);
        case '=': return compare(a, b) === 0 && (typeof a === typeof b || a === null || b === null);
        case '<>': return !(compare(a, b) === 0 && (typeof a === typeof b || a === null || b === null));
        case '<': return compare(a, b) < 0;
        case '>': return compare(a, b) > 0;
        case '<=': return compare(a, b) <= 0;
        default: return compare(a, b) >= 0;
      }
    }
  }
}

/** 수식 계산 — 결과 Value, 오류면 오류 코드 글자('#DIV/0!' 등) */
export function evaluate(src: string, ctx: Ctx): Value {
  try {
    const v = evalNode(parse(src), ctx);
    if (isArr(v)) return v.length === 1 && v[0].length === 1 ? v[0][0] : '#VALUE!';
    if (typeof v === 'number' && !Number.isFinite(v)) return '#NUM!';
    return v;
  } catch (e) {
    if (e instanceof FormulaError) return e.code;
    return '#VALUE!';
  }
}

export const isError = (v: Value) => typeof v === 'string' && ERROR_CODES.has(v);

// ── 참조 고쳐 쓰기 (복사·채우기·행/열 넣고 빼기) ──
function rebuild(src: string, toks: Tok[], refText: (t: Extract<Tok, { t: 'ref' }>) => string | null): string {
  let out = '';
  let last = 0;
  let broken = false;
  for (const t of toks) {
    if (t.t !== 'ref') continue;
    const text = refText(t);
    out += src.slice(last, t.s) + (text ?? '#REF!');
    if (text === null) broken = true;
    last = t.e;
  }
  out += src.slice(last);
  return broken ? out : out;
}

const refString = (t: Extract<Tok, { t: 'ref' }>, r: number, c: number) =>
  (t.sheet === null ? '' : (/^[A-Za-z_][A-Za-z0-9_]*$/.test(t.sheet) ? t.sheet : `'${t.sheet.replace(/'/g, "''")}'`) + '!')
  + (t.ac ? '$' : '') + colName(c) + (t.ar ? '$' : '') + (r + 1);

/** 복사·채우기 — 상대 참조만 dr·dc 만큼 옮긴다 */
export function shiftRefs(src: string, dr: number, dc: number): string {
  let toks: Tok[];
  try {
    toks = tokenize(src);
  } catch {
    return src;
  }
  return rebuild(src, toks, (t) => {
    const r = t.ar ? t.r : t.r + dr;
    const c = t.ac ? t.c : t.c + dc;
    if (r < 0 || c < 0 || r >= MAX_ROWS || c >= MAX_COLS) return null;
    return refString(t, r, c);
  });
}

/** 행·열 넣고 빼기 — target 시트를 가리키는 참조를 map 으로 옮긴다(null 이면 지워진 칸).
 *  범위(A1:A5)는 양 끝을 따로 — 끝이 지워지면 남은 쪽으로 줄이고, 전부 지워졌을 때만 #REF! */
export function remapRefs(src: string, currentSheet: string, target: string, map: (r: number, c: number) => { r: number; c: number } | null): string {
  let toks: Tok[];
  try {
    toks = tokenize(src);
  } catch {
    return src;
  }
  const isTarget = (t: Extract<Tok, { t: 'ref' }>) => (t.sheet ?? currentSheet).toLowerCase() === target.toLowerCase();
  let out = '';
  let last = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t !== 'ref') continue;
    const colon = toks[i + 1];
    const b = toks[i + 2];
    if (colon?.t === 'op' && colon.v === ':' && b?.t === 'ref') {
      // 범위 — 양 끝
      let text: string;
      if (!isTarget(t)) text = src.slice(t.s, b.e);
      else {
        const r1 = Math.min(t.r, b.r), r2 = Math.max(t.r, b.r), c1 = Math.min(t.c, b.c), c2 = Math.max(t.c, b.c);
        let a: { r: number; c: number } | null = null;
        let z: { r: number; c: number } | null = null;
        // 시작은 앞에서, 끝은 뒤에서 살아남은 첫 칸
        outer: for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { a = map(r, c); if (a) break outer; }
        outer2: for (let r = r2; r >= r1; r--) for (let c = c2; c >= c1; c--) { z = map(r, c); if (z) break outer2; }
        text = a && z ? refString(t, a.r, a.c) + ':' + refString({ ...b, sheet: null }, z.r, z.c) : '#REF!';
      }
      out += src.slice(last, t.s) + text;
      last = b.e;
      i += 2;
      continue;
    }
    const m = isTarget(t) ? map(t.r, t.c) : { r: t.r, c: t.c };
    out += src.slice(last, t.s) + (m ? refString(t, m.r, m.c) : '#REF!');
    last = t.e;
  }
  return out + src.slice(last);
}

/** 시트 이름이 바뀌면 참조도 */
export function renameSheetRefs(src: string, from: string, to: string): string {
  let toks: Tok[];
  try {
    toks = tokenize(src);
  } catch {
    return src;
  }
  return rebuild(src, toks, (t) => refString(t.sheet?.toLowerCase() === from.toLowerCase() ? { ...t, sheet: to } : t, t.r, t.c));
}
