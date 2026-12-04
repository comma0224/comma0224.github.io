"use client";

import { toast } from "@/components/toast";
import { beep } from "@/lib/beep";
import { isObject, localValue } from "@/lib/local-value";

// 사냥 타이머 상태 — 컴포넌트 밖(모듈)에 두어 다른 화면으로 가도 알림이 울린다

export interface HuntTimer {
  id: string;
  name: string;
  minutes: number;
  /** 도는 중이면 끝나는 시각 */
  endsAt: number | null;
  /** 시간이 됐고 아직 다시 시작하지 않음 */
  done: boolean;
}

interface TimerState {
  timers: HuntTimer[];
  sound: boolean;
  notify: boolean;
}

/** 닫혀 있는 동안 1분 넘게 지난 타이머는 조용히 끝낸다 */
const STALE = 60_000;

// 룬: 해방 뒤 '봉인된 룬의 힘' 15분(썬데이·헤이스트 10분) — 나무위키 '룬(메이플스토리)' 2026-10-10 확인. 쿠폰·비약은 보통 30분
const DEFAULT_STATE: TimerState = {
  timers: [
    { id: "rune", name: "룬", minutes: 15, endsAt: null, done: false },
    { id: "coupon", name: "경험치 쿠폰", minutes: 30, endsAt: null, done: false },
    { id: "doping", name: "도핑 (비약)", minutes: 30, endsAt: null, done: false },
  ],
  sound: true,
  notify: false,
};

const store = localValue<TimerState>("maple-hunt-timer:state", DEFAULT_STATE, (v) => (isObject(v) && Array.isArray(v.timers) ? { ...DEFAULT_STATE, ...(v as Partial<TimerState>) } : undefined));
const handles = new Map<string, ReturnType<typeof setTimeout>>();
let loaded = false;

function finish(id: string) {
  handles.delete(id);
  const state = store.get();
  const t = state.timers.find((x) => x.id === id);
  if (!t || t.endsAt === null) return;
  store.set({ ...state, timers: state.timers.map((x) => (x.id === id ? { ...x, endsAt: null, done: true } : x)) });
  toast(`${t.name} 시간이 됐어요.`);
  if (state.sound) beep();
  if (state.notify && "Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(`${t.name} 시간이 됐어요.`, { body: `${t.minutes}분이 지났어요.` });
    } catch {} // 안드로이드 크롬은 new Notification 을 막는다(서비스 워커로만) — 알림 글·소리는 이미 나감
  }
}

function schedule(t: HuntTimer) {
  clearTimeout(handles.get(t.id));
  handles.delete(t.id);
  if (t.endsAt !== null) handles.set(t.id, setTimeout(() => finish(t.id), Math.max(0, t.endsAt - Date.now())));
}

export const useTimers = () => store.use();

/** 화면이 처음 열릴 때 한 번(effect 에서) — 닫혀 있는 동안 한참 지난 것은 끝내고, 도는 것은 다시 맞춘다 */
export function loadTimers() {
  if (loaded) return;
  loaded = true;
  const saved = store.get();
  const now = Date.now();
  const timers = saved.timers.map((t) => (t.endsAt !== null && t.endsAt < now - STALE ? { ...t, endsAt: null, done: true } : t));
  if (timers.some((t, i) => t !== saved.timers[i])) store.set({ ...saved, timers });
  timers.forEach(schedule);
}

function setTimer(id: string, next: Partial<HuntTimer>) {
  const state = store.get();
  const timers = state.timers.map((t) => (t.id === id ? { ...t, ...next } : t));
  store.set({ ...state, timers });
  schedule(timers.find((t) => t.id === id)!);
}

export const start = (id: string) => {
  const t = store.get().timers.find((x) => x.id === id);
  if (t) setTimer(id, { endsAt: Date.now() + t.minutes * 60_000, done: false });
};
export const stop = (id: string) => setTimer(id, { endsAt: null, done: false });
export const setMinutes = (id: string, minutes: number) => setTimer(id, { minutes });

export function add(name: string, minutes: number) {
  const state = store.get();
  store.set({ ...state, timers: [...state.timers, { id: crypto.randomUUID(), name, minutes, endsAt: null, done: false }] });
}

export function remove(id: string) {
  clearTimeout(handles.get(id));
  handles.delete(id);
  const state = store.get();
  store.set({ ...state, timers: state.timers.filter((t) => t.id !== id) });
}

export const setOptions = (next: Partial<Pick<TimerState, "sound" | "notify">>) => store.set({ ...store.get(), ...next });
