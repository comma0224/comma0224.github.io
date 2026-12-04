// Spring 설정 변환 — application.properties ↔ application.yml
// YAML 은 설정 파일에 쓰는 기본 문법(맵·목록·따옴표·블록 글자·[a, b])만 읽음

type Value = string | Tree | Value[];
type Tree = Map<string, Value>;

const fail = (message: string): never => {
  throw new Error(message);
};

/* properties → 트리 */

// 끝이 \ 인 줄은 다음 줄과 이어 붙임
function logicalLines(text: string) {
  const out: { no: number; text: string }[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const no = i + 1;
    let line = lines[i].trimStart();
    while (/(^|[^\\])(\\\\)*\\$/.test(line) && i + 1 < lines.length) line = line.slice(0, -1) + lines[++i].trimStart();
    if (line && !line.startsWith('#') && !line.startsWith('!')) out.push({ no, text: line });
  }
  return out;
}

// 값의 이스케이프 — \n \t 가 등은 글자로, 그 밖의 \x 는 x
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', f: '\f' };
const unescapeValue = (v: string) =>
  v.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c: string) => (c.length === 5 ? String.fromCharCode(parseInt(c.slice(1), 16)) : (ESCAPES[c] ?? c)));
const escapeValue = (v: string) => v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r');

// a.b[0].c → ['a', 'b', 0, 'c']
function keyPath(key: string, no: number) {
  return key.split('.').flatMap((part) => {
    const m = /^([^[\]]*)((?:\[\d+\])*)$/.exec(part);
    if (!m || (!m[1] && !m[2])) return fail(`${no}번째 줄 키(${key})를 읽지 못했어요..`);
    const indexes = [...m[2].matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1]));
    return m[1] ? [m[1], ...indexes] : indexes;
  });
}

function parseProperties(text: string) {
  const root: Tree = new Map();
  for (const { no, text: line } of logicalLines(text)) {
    // 키 끝 = \ 로 이스케이프하지 않은 첫 = : 공백 (key\ name=v 처럼 키 안의 공백·= 은 \ 를 붙임)
    const at = line.replace(/\\./g, '__').search(/[=:\s]/);
    const key = unescapeValue((at < 0 ? line : line.slice(0, at)).trim());
    const value = unescapeValue(at < 0 ? '' : line.slice(at).replace(/^\s*[=:]?\s*/, ''));
    const path = keyPath(key, no);
    let node: Tree | Value[] = root;
    path.forEach((seg, i) => {
      const last = i === path.length - 1;
      const nextIsIndex = typeof path[i + 1] === 'number';
      const get = (n: Tree | Value[]) => (n instanceof Map ? n.get(seg as string) : n[seg as number]);
      const set = (n: Tree | Value[], v: Value) => (n instanceof Map ? n.set(seg as string, v) : (n[seg as number] = v));
      if ((typeof seg === 'number') === node instanceof Map) fail(`${no}번째 줄 ${key} 가 앞의 키와 맞지 않아요..`);
      const current = get(node);
      if (last) {
        if (current !== undefined && typeof current !== 'string') fail(`${no}번째 줄 ${key} 는 이미 하위 항목이 있는 키예요..`);
        set(node, value);
        return;
      }
      if (typeof current === 'string') fail(`${no}번째 줄 ${key} 의 앞부분이 이미 값으로 쓰였어요..`);
      const child = current ?? (nextIsIndex ? [] : new Map());
      set(node, child);
      node = child as Tree | Value[];
    });
  }
  return root;
}

/* 트리 → YAML */

// 줄바꿈 같은 제어 문자는 큰따옴표(JSON 과 같은 이스케이프), YAML 문법과 겹치면 작은따옴표
const quoteYaml = (v: string) =>
  /[\u0000-\u001f]/.test(v) ? JSON.stringify(v) : v === '' || /^\s|\s$|: | #|^[-?:,[\]{}#&*!|>'"%@`]/.test(v) ? `'${v.replace(/'/g, "''")}'` : v;

function writeNode(value: Value, indent: number): string[] {
  const pad = ' '.repeat(indent);
  if (value instanceof Map) {
    return [...value].flatMap(([k, v]) => {
      const key = quoteYaml(k);
      if (typeof v === 'string') return [`${pad}${key}: ${quoteYaml(v)}`];
      const isEmpty = v instanceof Map ? v.size === 0 : v.length === 0;
      if (isEmpty) return [`${pad}${key}: ${v instanceof Map ? '{}' : '[]'}`];
      return [`${pad}${key}:`, ...writeNode(v, indent + 2)];
    });
  }
  if (Array.isArray(value)) {
    return value.filter((v) => v !== undefined).flatMap((v) => {
      if (typeof v === 'string') return [`${pad}- ${quoteYaml(v)}`];
      // 목록 안의 맵·목록은 첫 줄을 '- ' 뒤에 붙임
      const [first, ...rest] = writeNode(v, indent + 2);
      return [`${pad}- ${first.trimStart()}`, ...rest];
    });
  }
  return [`${pad}${quoteYaml(value)}`];
}

export function propertiesToYaml(text: string) {
  // Spring 의 #--- 는 문서 나눔 → YAML 의 ---
  return text
    .split(/^#---\s*$/m)
    .map((doc) => writeNode(parseProperties(doc), 0).join('\n'))
    .join('\n---\n');
}

/* YAML → 트리 */

interface Line {
  no: number;
  indent: number;
  text: string;
}

// 따옴표 밖의 ' #' 뒤는 주석
function stripComment(text: string) {
  let quote = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i).trimEnd();
  }
  return text.trimEnd();
}

function scalar(raw: string, no: number): Value {
  const v = raw.trim();
  if (v.startsWith("'")) return v.endsWith("'") && v.length > 1 ? v.slice(1, -1).replace(/''/g, "'") : fail(`${no}번째 줄 따옴표가 닫히지 않았어요..`);
  if (v.startsWith('"')) {
    try {
      return JSON.parse(v) as string;
    } catch {
      return fail(`${no}번째 줄 따옴표 글자를 읽지 못했어요..`);
    }
  }
  if (v.startsWith('[') && v.endsWith(']')) return v.slice(1, -1).trim() ? v.slice(1, -1).split(',').map((x) => scalar(x, no)) : [];
  if (v === '{}') return new Map();
  if (v.startsWith('{')) return fail(`${no}번째 줄 { } 형식 맵은 지원하지 않아요.. 줄을 나눠 적어 주세요.`);
  return v;
}

const KEY_LINE = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^'"][^:]*?|[^:]+?)\s*:(?:\s+(.*)|$)/;

function parseBlock(lines: Line[], start: number, indent: number): [Value, number] {
  const isItem = (l: Line) => l.text === '-' || l.text.startsWith('- ');
  if (isItem(lines[start])) {
    const list: Value[] = [];
    let i = start;
    while (i < lines.length && lines[i].indent === indent && isItem(lines[i])) {
      const content = lines[i].text.slice(1).trimStart();
      if (!content) {
        if (lines[i + 1]?.indent > indent) {
          const [v, next] = parseBlock(lines, i + 1, lines[i + 1].indent);
          list.push(v);
          i = next;
        } else {
          list.push('');
          i++;
        }
      } else if (KEY_LINE.test(content) && !/^['"[]/.test(content.trim()) || /^-( |$)/.test(content)) {
        // '- key: v' → 그 줄을 '- ' 뒤 칸 위치의 맵으로 다시 읽음
        const column = indent + lines[i].text.length - content.length;
        lines[i] = { ...lines[i], indent: column, text: content };
        const [v, next] = parseBlock(lines, i, column);
        list.push(v);
        i = next;
      } else {
        list.push(scalar(content, lines[i].no));
        i++;
      }
    }
    return [list, i];
  }

  const map: Tree = new Map();
  let i = start;
  while (i < lines.length && lines[i].indent === indent && !isItem(lines[i])) {
    const { no, text } = lines[i];
    const m = KEY_LINE.exec(text) ?? fail(`${no}번째 줄을 읽지 못했어요.. '키: 값' 형식인지 확인해 주세요.`);
    const key = String(scalar(m[1], no));
    const rest = m[2]?.trim() ?? '';
    i++;
    if (/^[|>][+-]?$/.test(rest)) {
      // 블록 글자 — | 는 줄바꿈 그대로, > 는 한 줄로
      const body: string[] = [];
      while (i < lines.length && lines[i].indent > indent) body.push(lines[i++].text);
      map.set(key, body.join(rest.startsWith('|') ? '\n' : ' '));
    } else if (rest) {
      map.set(key, scalar(rest, no));
    } else if (i < lines.length && (lines[i].indent > indent || (lines[i].indent === indent && isItem(lines[i])))) {
      const [v, next] = parseBlock(lines, i, lines[i].indent);
      map.set(key, v);
      i = next;
    } else {
      map.set(key, '');
    }
  }
  if (i < lines.length && lines[i].indent > indent) fail(`${lines[i].no}번째 줄 들여쓰기가 맞지 않아요..`);
  return [map, i];
}

function parseYamlDoc(text: string): Value {
  const lines: Line[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (/^\s*\t/.test(raw)) fail(`${i + 1}번째 줄 들여쓰기에 탭이 있어요.. 공백으로 바꿔 주세요.`);
    const body = stripComment(raw);
    if (body.trim()) lines.push({ no: i + 1, indent: body.length - body.trimStart().length, text: body.trim() });
  });
  if (!lines.length) return new Map();
  const [value, next] = parseBlock(lines, 0, lines[0].indent);
  if (next < lines.length) fail(`${lines[next].no}번째 줄 들여쓰기가 맞지 않아요..`);
  return value;
}

function flatten(value: Value, prefix: string, out: string[]) {
  if (value instanceof Map) {
    if (!value.size && prefix) out.push(`${prefix}=`);
    value.forEach((v, k) => {
      const key = k.replace(/[\s=:\\]/g, (c) => `\\${c}`); // 키 안의 공백·= · : 은 \ 를 붙여야 키가 이어짐
      flatten(v, prefix ? `${prefix}.${key}` : key, out);
    });
  } else if (Array.isArray(value)) {
    if (!value.length && prefix) out.push(`${prefix}=`);
    value.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
  } else {
    out.push(`${prefix}=${escapeValue(value)}`);
  }
  return out;
}

export function yamlToProperties(text: string) {
  return text
    .split(/^---\s*$/m)
    .filter((doc) => doc.trim())
    .map((doc) => {
      const value = parseYamlDoc(doc);
      if (!(value instanceof Map)) fail('맨 위는 키: 값 형식이어야 해요..');
      return flatten(value, '', []).join('\n');
    })
    .join('\n#---\n');
}
