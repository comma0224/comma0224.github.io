"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// 이 브라우저에 기억하는 값(localStorage) — 화면 여러 곳이 같이 보고 바뀌면 같이 그린다. 브라우저 저장소는 이 파일을 거쳐서만 쓴다(ESLint 가 본다).
// 이름은 "도구slug:무엇"(메이플은 'maple-search:…' — 옛 사이트 'maple:…' 와 겹치지 않게), 사이트 것은 SiteKey 뿐.
// 로그인이 없는 사이트라 이 브라우저의 값은 모두가 같이 쓴다(comma.rest 는 계정마다 나눔).
// 서버 첫 그리기와 읽기 실패(사생활 보호 창·모양이 다른 값)는 기본값.
// read 는 저장된 값(JSON 을 푼 것 — JSON 이 아니던 옛 값은 글자 그대로)을 쓸 수 있는 값으로 바꾼다: 못 쓰면 undefined(→ 기본값),
// 일부만 맞으면 맞는 칸만 살리고 나머지는 기본값으로 채워 돌려준다(새 칸이 생겨도 옛 설정이 통째로 사라지지 않게)

/** 사이트 것(도구에 딸리지 않음 — 누가 로그인하든 같은 값) */
type SiteKey = "lang";
export type LocalKey = SiteKey | `${string}:${string}`;

// 다른 탭이 바꾼 값도 바로 — 첫 화면을 다른 탭에 열어 둔 채 도구를 열 때(최근 쓴 도구) 등
const stores = new Set<() => void>();
if (typeof window !== "undefined") window.addEventListener("storage", () => stores.forEach((f) => f()));

/** 이름이 그때그때 정해지는 값(메모마다 하나인 캐시처럼) — 화면 여러 곳이 같이 보지 않는 것만. 보통은 localValue. 못 쓰는 브라우저에선 없는 것으로. removeAll 은 누구 것이든 그 이름으로 시작하는 값 모두 */
export const rawLocal = {
  get(key: LocalKey): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: LocalKey, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {} // 자리가 없으면 기억하지 않는다
  },
  remove(key: LocalKey) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
  removeAll(prefix: LocalKey) {
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
    } catch {}
  },
};

/** 탭을 닫으면 사라지는 표시(sessionStorage — '이번엔 묻지 않기' 등) */
export const tabFlag = {
  has(key: LocalKey): boolean {
    try {
      return sessionStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  },
  set(key: LocalKey) {
    try {
      sessionStorage.setItem(key, "1");
    } catch {}
  },
};

export function localValue<T>(key: LocalKey, fallback: T, read: (v: unknown) => T | undefined) {
  let cache: { raw: string | null; value: T } | null = null;
  const subs = new Set<() => void>();
  const get = (): T => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {}
    if (cache && cache.raw === raw) return cache.value;
    let value = fallback;
    if (raw !== null) {
      let v: unknown = raw;
      try {
        v = JSON.parse(raw);
      } catch {} // JSON 이 아닌 옛 값 — 글자 그대로 read 에
      value = read(v) ?? fallback;
    }
    cache = { raw, value };
    return value;
  };
  const set = (value: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
    cache = null;
    subs.forEach((f) => f());
  };
  stores.add(() => subs.forEach((f) => f()));
  const subscribe = (f: () => void) => {
    subs.add(f);
    return () => subs.delete(f);
  };
  const use = () => useSyncExternalStore(subscribe, get, () => fallback);
  return { get, set, use };
}

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** read 로 — 글자 목록이면 그대로 */
export const readStrings = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every((x) => typeof x === "string") ? v : undefined);

/** read 로 — 기본값과 같은 이름·같은 종류(typeof)인 칸만 살리고 나머지는 기본값. ok 로 칸마다 더 엄격히 볼 수 있다(목록 안 값인지 등) */
export function readFields<T extends Record<string, unknown>>(fallback: T, ok: { [K in keyof T]?: (v: T[K]) => boolean } = {}) {
  return (v: unknown): T | undefined => {
    if (!isObject(v)) return undefined;
    const out = { ...fallback };
    for (const k of Object.keys(fallback) as (keyof T)[]) {
      const x = v[k as string];
      if (typeof x === typeof fallback[k] && (ok[k]?.(x as T[keyof T]) ?? true)) out[k] = x as T[keyof T];
    }
    return out;
  };
}

/** 지금 시각 — interval 마다 다시 그림, null 이면 멈춘다(진행 중일 때만 초를 세는 화면 — 멈춘 동안엔 마지막 시각). 서버 첫 그리기는 null(시간이 달라 어긋나지 않게) */
export function useNow(interval: number | null = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick);
    const id = interval === null ? undefined : setInterval(tick, interval);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [interval]);
  return now;
}
