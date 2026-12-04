// 통합 문서 계산 — 수식 칸을 전부 계산해 둔다(기억해 가며 한 번씩, 순환은 #CYCLE!). 칸 하나가 바뀌면 통째로 다시 — 수식 수천 개까지는 수 ms
import { evaluate, type Ctx } from './formula';
import { addr, type Sheet, type Value, type Workbook } from './model';

type Computed = Record<string, Record<string, Value>>; // sheet id → 주소 → 값

export function computeAll(wb: Workbook): Computed {
  const out: Computed = {};
  const byName = new Map(wb.sheets.map((s) => [s.name.toLowerCase(), s]));
  const memo = new Map<string, Value>();
  const busy = new Set<string>();
  for (const s of wb.sheets) out[s.id] = {};

  const valueOf = (sheet: Sheet, r: number, c: number): Value => {
    const a = addr(r, c);
    const cell = sheet.cells[a];
    if (!cell) return null;
    if (!cell.f) return cell.v;
    const key = sheet.id + '!' + a;
    if (memo.has(key)) return memo.get(key)!;
    if (busy.has(key)) return '#CYCLE!';
    busy.add(key);
    const ctx: Ctx = {
      cell(name, rr, cc) {
        const target = name === null ? sheet : byName.get(name.toLowerCase());
        if (!target) return '#REF!';
        return valueOf(target, rr, cc);
      },
    };
    const v = evaluate(cell.f, ctx);
    busy.delete(key);
    memo.set(key, v);
    out[sheet.id][a] = v;
    return v;
  };

  for (const s of wb.sheets) {
    for (const a of Object.keys(s.cells)) {
      const cell = s.cells[a];
      if (!cell.f || out[s.id][a] !== undefined) continue;
      const m = /^([A-Z]+)(\d+)$/.exec(a);
      if (!m) continue;
      valueOf(s, parseInt(m[2], 10) - 1, colOf(m[1]));
    }
  }
  return out;
}

function colOf(name: string) {
  let n = 0;
  for (const ch of name) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** 보이는 값 — 수식이면 계산 결과, 아니면 그대로 */
export function shownValue(sheet: Sheet, computed: Computed, a: string): Value {
  const cell = sheet.cells[a];
  if (!cell) return null;
  if (cell.f) return computed[sheet.id]?.[a] ?? null;
  return cell.v;
}
