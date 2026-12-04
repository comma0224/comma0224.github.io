// 되돌리기·다시 하기 — 단계 목록과 커서(앞 cursor 개가 살아 있는 단계). 새 단계를 넣으면 커서 뒤(다시 하기 몫)는 버린다
import { isGeometry, newId, type Op, type Step } from "./ops";

export interface History {
  steps: Step[];
  cursor: number;
}

export const EMPTY_HISTORY: History = { steps: [], cursor: 0 };

export const fromSteps = (steps: Step[]): History => ({ steps, cursor: steps.length });

/** 지금 살아 있는 단계 */
export const active = (h: History) => (h.cursor === h.steps.length ? h.steps : h.steps.slice(0, h.cursor));

export const canUndo = (h: History) => h.cursor > 0;
export const canRedo = (h: History) => h.cursor < h.steps.length;

export function push(h: History, op: Op): History {
  const steps = [...h.steps.slice(0, h.cursor), { id: newId(), on: true, op }];
  return { steps, cursor: steps.length };
}

export const undo = (h: History): History => (canUndo(h) ? { ...h, cursor: h.cursor - 1 } : h);
export const redo = (h: History): History => (canRedo(h) ? { ...h, cursor: h.cursor + 1 } : h);

/** 눈 아이콘 — 좌표 기준을 바꾸는 단계(자르기 등)는 끌 수 없다 */
export function toggle(h: History, id: string): History {
  const steps = h.steps.map((s) => (s.id === id && !isGeometry(s.op) ? { ...s, on: !s.on } : s));
  return { ...h, steps };
}

/** 뺄 수 있는지 — 좌표 기준을 바꾸는 단계는 살아 있는 마지막 단계일 때만 */
export function removable(h: History, id: string) {
  const i = h.steps.findIndex((s) => s.id === id);
  if (i < 0 || i >= h.cursor) return false;
  return !isGeometry(h.steps[i].op) || i === h.cursor - 1;
}

export function remove(h: History, id: string): History {
  if (!removable(h, id)) return h;
  const steps = h.steps.filter((s) => s.id !== id);
  return { steps, cursor: Math.min(h.cursor - 1, steps.length) };
}
