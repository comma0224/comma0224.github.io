// 되돌리기·다시 하기 — 통합 문서 전체 스냅샷(시트 객체는 바뀐 것만 새로 만들어 공유). 최근 100번
interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

const LIMIT = 100;

export const fresh = <T>(present: T): History<T> => ({ past: [], present, future: [] });

export function commit<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  const past = h.past.length >= LIMIT ? h.past.slice(1) : h.past;
  return { past: [...past, h.present], present: next, future: [] };
}

/** 같은 칸을 연달아 고칠 때(글자 입력 등) 마지막 기록을 덮어쓴다 */
export function amend<T>(h: History<T>, next: T): History<T> {
  return { ...h, present: next };
}

export const canUndo = <T>(h: History<T>) => h.past.length > 0;
export const canRedo = <T>(h: History<T>) => h.future.length > 0;

export function undo<T>(h: History<T>): History<T> {
  if (!canUndo(h)) return h;
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] };
}

export function redo<T>(h: History<T>): History<T> {
  if (!canRedo(h)) return h;
  return { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) };
}
