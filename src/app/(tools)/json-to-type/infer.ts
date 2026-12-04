// JSON 값 → 타입 모양을 모아 TypeScript interface / Java record 로 출력

type Prim = 'string' | 'int' | 'float' | 'boolean' | 'null';

interface Shape {
  prims: Set<Prim>;
  obj: { fields: Map<string, { shape: Shape; count: number }>; count: number } | null;
  arr: Shape | null; // 배열 원소들을 합친 모양 (빈 배열이면 prims·obj·arr 모두 비어 있음)
}

const empty = (): Shape => ({ prims: new Set(), obj: null, arr: null });

// 값 하나를 모양에 더함 — 배열 안 객체들은 필드를 합치고, 빠진 필드는 나중에 선택(?)으로
function add(shape: Shape, value: unknown) {
  if (value === null) shape.prims.add('null');
  else if (typeof value === 'string') shape.prims.add('string');
  else if (typeof value === 'boolean') shape.prims.add('boolean');
  else if (typeof value === 'number') shape.prims.add(Number.isInteger(value) ? 'int' : 'float');
  else if (Array.isArray(value)) {
    shape.arr ??= empty();
    for (const item of value) add(shape.arr, item);
  } else if (typeof value === 'object') {
    shape.obj ??= { fields: new Map(), count: 0 };
    shape.obj.count++;
    for (const [key, v] of Object.entries(value)) {
      let field = shape.obj.fields.get(key);
      if (!field) shape.obj.fields.set(key, (field = { shape: empty(), count: 0 }));
      field.count++;
      add(field.shape, v);
    }
  }
}

// 'user_name', 'user-name' → 'UserName'
function pascal(key: string) {
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  return /^[0-9]/.test(name) ? `T${name}` : name || 'Item';
}
const camel = (key: string) => {
  const p = pascal(key);
  return p[0].toLowerCase() + p.slice(1);
};
// 배열 필드 이름의 단수형 — items → Item, categories → Category
function singular(name: string) {
  if (/ies$/.test(name)) return name.slice(0, -3) + 'y';
  if (/(ss|us)$/.test(name)) return name;
  if (/s$/.test(name)) return name.slice(0, -1);
  return `${name}Item`;
}

const JAVA_RESERVED = new Set('abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while record var yield'.split(' '));

export type Lang = 'ts' | 'java';

export function generate(json: string, rootName: string, lang: Lang) {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (e) {
    throw new Error(`JSON 형식이 아니에요.. ${e instanceof Error ? e.message : ''}`.trim());
  }
  const root = empty();
  add(root, value);

  const blocks: string[] = [];
  const used = new Set<string>();
  const unique = (name: string) => {
    let n = name;
    for (let i = 2; used.has(n); i++) n = `${name}${i}`;
    used.add(n);
    return n;
  };

  // 객체 모양 하나를 이름 붙인 타입으로 내보내고 이름을 돌려줌 (자식 타입은 부모 뒤에)
  function emitObject(shape: NonNullable<Shape['obj']>, typeName: string) {
    const lines: string[] = [];
    const later: (() => void)[] = [];
    const index = blocks.push('') - 1;
    for (const [key, { shape: fieldShape, count }] of shape.fields) {
      const optional = count < shape.count;
      const type = typeOf(fieldShape, pascal(key), later);
      if (lang === 'ts') {
        const prop = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
        lines.push(`  ${prop}${optional ? '?' : ''}: ${type};`);
      } else {
        let field = camel(key);
        if (JAVA_RESERVED.has(field)) field += '_';
        lines.push(`${field === key ? '' : `@JsonProperty(${JSON.stringify(key)}) `}${type} ${field}`);
      }
    }
    blocks[index] =
      lang === 'ts'
        ? `export interface ${typeName} {\n${lines.join('\n')}\n}`
        : `public record ${typeName}(\n${lines.map((l) => `    ${l}`).join(',\n')}\n) {}`;
    later.forEach((f) => f());
  }

  // 모양 → 타입 글자. 객체 타입은 later 에 미뤄 부모 다음에 나오게
  function typeOf(shape: Shape, name: string, later: (() => void)[]): string {
    const parts: string[] = [];
    if (shape.obj) {
      const obj = shape.obj;
      // 이름은 지금 정하고 내용은 나중에 출력
      const typeName = unique(name);
      later.push(() => emitObject(obj, typeName));
      parts.push(typeName);
    }
    if (shape.arr) {
      const item = typeOf(shape.arr, singular(name), later);
      parts.push(lang === 'ts' ? (/[ |]/.test(item) ? `(${item})[]` : `${item}[]`) : `List<${item}>`);
    }
    const prims = [...shape.prims];
    if (lang === 'ts') {
      const ts = new Set(prims.map((p) => (p === 'int' || p === 'float' ? 'number' : p)));
      // null 은 맨 뒤
      parts.push(...[...ts].filter((p) => p !== 'null'));
      if (ts.has('null')) parts.push('null');
      return parts.length ? parts.join(' | ') : 'unknown';
    }
    const nonNull = prims.filter((p) => p !== 'null');
    if (nonNull.length) {
      const javaPrim = nonNull.every((p) => p === 'int') ? 'Long' : nonNull.every((p) => p === 'int' || p === 'float') ? 'Double' : nonNull.length === 1 ? (nonNull[0] === 'string' ? 'String' : 'Boolean') : 'Object';
      parts.push(javaPrim);
    }
    return parts.length === 1 ? parts[0] : 'Object';
  }

  if (root.obj && !root.arr && !root.prims.size) emitObject(root.obj, unique(pascal(rootName) || 'Root'));
  else {
    const later: (() => void)[] = [];
    const type = typeOf(root, pascal(rootName) || 'Root', later);
    later.forEach((f) => f());
    const alias = lang === 'ts' ? `export type ${unique(pascal(rootName) || 'Root')} = ${type};` : `// 최상위 타입: ${type}`;
    blocks.unshift(alias);
  }
  const text = blocks.filter(Boolean).join('\n\n');
  if (lang === 'java' && text.includes('@JsonProperty')) return `import com.fasterxml.jackson.annotation.JsonProperty;\nimport java.util.List;\n\n${text}`;
  if (lang === 'java' && text.includes('List<')) return `import java.util.List;\n\n${text}`;
  return text;
}
