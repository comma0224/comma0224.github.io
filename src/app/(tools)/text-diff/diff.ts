// Myers 차이 계산 — 줄 단위로 비교하고, 바뀐 줄끼리는 글자 단위로 다시 비교

type Edit = ['=', number, number] | ['-', number] | ['+', number];

// 차이가 이보다 많으면 메모리를 아끼려고 남은 부분을 통째로 삭제·추가로 봄
const MAX_D = 2000;

function myers<T>(a: T[], b: T[]): { edits: Edit[]; approx: boolean } {
  const n = a.length;
  const m = b.length;
  const max = n + m;
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  for (let d = 0; d <= Math.min(max, MAX_D); d++) {
    trace.push(v.slice(off - d, off + d + 1));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) return { edits: backtrack(trace, n, m), approx: false };
    }
  }
  const edits: Edit[] = [];
  for (let i = 0; i < n; i++) edits.push(['-', i]);
  for (let j = 0; j < m; j++) edits.push(['+', j]);
  return { edits, approx: true };
}

function backtrack(trace: Int32Array[], n: number, m: number) {
  const edits: Edit[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d > 0; d--) {
    const V = (k: number) => trace[d][k + d];
    const k = x - y;
    const prevK = k === -d || (k !== d && V(k - 1) < V(k + 1)) ? k + 1 : k - 1;
    const prevX = V(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) edits.push(['=', --x, --y]);
    if (x === prevX) edits.push(['+', --y]);
    else edits.push(['-', --x]);
  }
  while (x > 0 && y > 0) edits.push(['=', --x, --y]);
  return edits.reverse();
}

// 앞뒤 같은 부분은 빼고 가운데만 Myers 로 (보통 훨씬 빠름)
function diff<T>(a: T[], b: T[]) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  const core = myers(a.slice(start, endA), b.slice(start, endB));
  const edits: Edit[] = [];
  for (let i = 0; i < start; i++) edits.push(['=', i, i]);
  for (const e of core.edits) {
    if (e[0] === '=') edits.push(['=', e[1] + start, e[2] + start]);
    else edits.push([e[0], e[1] + start] as Edit);
  }
  for (let i = 0; i < a.length - endA; i++) edits.push(['=', endA + i, endB + i]);
  return { edits, approx: core.approx };
}

export interface Part {
  text: string;
  changed: boolean;
}

export interface Row {
  type: 'equal' | 'delete' | 'insert';
  a?: number; // 원본 줄 번호 (1부터)
  b?: number;
  parts: Part[];
}

const MAX_INLINE = 2000;

// 바뀐 줄 한 쌍을 글자 단위로 — 너무 길거나 거의 다르면 줄 전체를 바뀐 것으로
function inline(a: string, b: string): [Part[], Part[]] {
  const whole: [Part[], Part[]] = [[{ text: a, changed: false }], [{ text: b, changed: false }]];
  if (a.length > MAX_INLINE || b.length > MAX_INLINE) return whole;
  const ca = Array.from(a);
  const cb = Array.from(b);
  const { edits, approx } = diff(ca, cb);
  if (approx) return whole;
  const left: Part[] = [];
  const right: Part[] = [];
  const push = (list: Part[], text: string, changed: boolean) => {
    const last = list[list.length - 1];
    if (last && last.changed === changed) last.text += text;
    else list.push({ text, changed });
  };
  for (const e of edits) {
    if (e[0] === '=') {
      push(left, ca[e[1]], false);
      push(right, cb[e[2]], false);
    } else if (e[0] === '-') push(left, ca[e[1]], true);
    else push(right, cb[e[1]], true);
  }
  // 같은 글자가 거의 없으면 강조가 오히려 읽기 어려움
  const same = left.filter((p) => !p.changed).reduce((s, p) => s + p.text.length, 0);
  return same < Math.min(a.length, b.length) / 3 ? whole : [left, right];
}

export function diffLines(before: string, after: string) {
  const a = before.split(/\r?\n/);
  const b = after.split(/\r?\n/);
  const { edits, approx } = diff(a, b);
  const rows: Row[] = [];
  let deleted: number[] = [];
  let inserted: number[] = [];
  const flush = () => {
    const pairs = Math.min(deleted.length, inserted.length);
    const parts = Array.from({ length: pairs }, (_, i) => inline(a[deleted[i]], b[inserted[i]]));
    deleted.forEach((i, n) => rows.push({ type: 'delete', a: i + 1, parts: n < pairs ? parts[n][0] : [{ text: a[i], changed: false }] }));
    inserted.forEach((j, n) => rows.push({ type: 'insert', b: j + 1, parts: n < pairs ? parts[n][1] : [{ text: b[j], changed: false }] }));
    deleted = [];
    inserted = [];
  };
  for (const e of edits) {
    if (e[0] === '=') {
      flush();
      rows.push({ type: 'equal', a: e[1] + 1, b: e[2] + 1, parts: [{ text: a[e[1]], changed: false }] });
    } else if (e[0] === '-') deleted.push(e[1]);
    else inserted.push(e[1]);
  }
  flush();
  return {
    rows,
    approx,
    added: rows.filter((r) => r.type === 'insert').length,
    removed: rows.filter((r) => r.type === 'delete').length,
  };
}
