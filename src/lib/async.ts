"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast";

/**
 * 일 하나 하기 — 실패하면 백엔드가 준 문장을 위험 알림으로(던지지 않으니 쓰는 쪽에 try/catch 가 없다). 성공 true · 실패 false.
 *   ok: 성공 알림 문장(결과가 화면에 안 보일 때만 — 저장·복사·보내기) · undo: 먼저 바꿔 둔 화면을 실패하면 되돌린다
 *   setColor(next); attempt(() => setMemoColor(id, next), { undo: () => setColor(before) });
 */
export async function attempt(work: () => Promise<unknown>, { ok, undo }: { ok?: string; undo?: () => void } = {}): Promise<boolean> {
  try {
    await work();
    if (ok) toast(ok);
    return true;
  } catch (e) {
    undo?.();
    toast((e as Error).message, "danger");
    return false;
  }
}

/**
 * 버튼이 부르는 일(저장·삭제·보내기) — attempt 에 도는 동안 busy(버튼을 막는다)를 더한 것.
 *   const save = useAction();
 *   <Button disabled={save.busy} onClick={() => save.run(() => api(...), "저장했어요").then((ok) => ok && onClose())}>
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (work: () => Promise<unknown>, ok?: string): Promise<boolean> => {
    setBusy(true);
    try {
      return await attempt(work, { ok });
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, run };
}

/**
 * 화면이 받는 자료 — 받는 중(data undefined) · 처음 받기 실패(error → LoadError, 다시 시도는 reload) · 결과.
 * - deps 가 바뀌면(다른 폴더·다른 날) 옛 자료를 비우고 새로 받는다 — 새 이름 아래 옛 목록이 잠깐 보이지 않게
 * - 같은 대상을 다시 받을 땐(reload — 고친 뒤·주기적 확인) 옛 자료를 그대로 두고, 실패해도 화면은 두고 위험 알림만
 * - 늦게 온 옛 응답은 버린다. 화면에서 바로 고칠 땐 setData
 * - keep: 찾기·쪽 넘기기처럼 같은 목록을 다른 조건으로 다시 받는 화면 — deps 가 바뀌어도 옛 자료를 두고 받아, 글자를 칠 때마다 목록이 비었다 차지 않는다
 *   const { data, error, reload } = useLoad(() => loadAlarms(), []);
 *   if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <Spinner />;
 */
export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[], { keep = false }: { keep?: boolean } = {}) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState("");
  const [shownDeps, setShownDeps] = useState(deps);
  if (deps.length !== shownDeps.length || deps.some((d, i) => !Object.is(d, shownDeps[i]))) {
    // 대상이 바뀜 — 그리는 중에 비운다(React 가 권하는 '바뀐 값에 맞춰 상태 고치기', 옛 자료가 한 번도 안 그려짐)
    setShownDeps(deps);
    if (!keep) {
      setData(undefined);
      setError("");
    }
  }

  const loadRef = useRef(load);
  const hasData = useRef(false);
  useEffect(() => {
    loadRef.current = load; // 다시 받을 땐 가장 최근에 그린 load 로(그리는 중엔 ref 를 바꾸지 않는다)
    hasData.current = data !== undefined;
  });
  const seq = useRef(0);

  const reload = useCallback(() => {
    const id = ++seq.current;
    return loadRef.current().then(
      (v) => {
        if (id !== seq.current) return;
        setData(v);
        setError("");
      },
      (e: Error) => {
        if (id !== seq.current) return;
        if (hasData.current) toast(e.message, "danger");
        else setError(e.message);
      },
    );
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- 다시 받을 때를 쓰는 쪽이 deps 로 정한다
  useEffect(() => void reload(), deps);
  return { data, error, reload, setData };
}

type PollOptions = {
  /** false 면 묻지 않는다(받는 중일 때만 묻는 화면 — 켜지면 다시 시작) */
  enabled?: boolean;
  /** 숨긴 탭에서도 묻는다(윈도우 메일 앱 — 트레이에 숨어 있어도 새 메일을 알린다). 기본은 숨기면 멈추고 다시 보이면 바로 */
  hidden?: boolean;
  /** 창에 돌아올 때(focus)도 바로 묻는다 — 탭은 그대로 보이는 채 다른 창을 보다 온 경우 */
  focus?: boolean;
  /** 켜질 때 바로 묻지 않고 ms 뒤에 처음 — 시작 버튼이 이미 한 번 물은 화면(같은 요청을 두 번 보내지 않게) */
  wait?: boolean;
  /** 바뀌면 지금 차례를 버리고 바로 다시 시작(다른 기간·다른 대상) */
  key?: unknown;
};

/**
 * 주기적으로 묻기 — 앞 요청이 끝난 뒤 ms 를 기다려 다음(느린 응답이 겹쳐 쌓이지 않게), 숨긴 탭에선 멈추고 다시 보이면 바로.
 * fn 이 숫자를 돌려주면 다음까지 그만큼 기다린다(가져오는 중엔 자주처럼 응답 따라 바뀌는 간격). fn 의 실패는 쓰는 쪽이 처리한다(여기선 다음 차례만 잡음).
 * 돌려주는 함수는 '지금 바로 한 번'(도는 중이면 끝나자마자 한 번 더)
 *   usePoll(() => load(true), 5000, { enabled: busy, wait: true });
 */
export function usePoll(fn: () => Promise<number | void> | void, ms: number, { enabled = true, hidden = false, focus = false, wait = false, key }: PollOptions = {}) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn; // 가장 최근에 그린 fn 으로(그리는 중엔 ref 를 바꾸지 않는다)
  });
  const nowRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let running = false;
    let again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      clearTimeout(timer);
      if (!alive) return;
      if (running) {
        again = true;
        return;
      }
      if (!hidden && document.visibilityState !== "visible") return; // 다시 보이면 onShow 가 이어 간다
      running = true;
      Promise.resolve()
        .then(() => fnRef.current())
        .then(
          (next) => (typeof next === "number" ? next : ms),
          () => ms,
        )
        .then((next) => {
          running = false;
          if (!alive) return;
          if (again) {
            again = false;
            run();
          } else timer = setTimeout(run, next);
        });
    };
    const onShow = () => document.visibilityState === "visible" && run();
    nowRef.current = run;
    timer = setTimeout(run, wait ? ms : 0); // 바로여도 다음 차례로 — 개발 모드의 두 번 켜기에 요청이 두 번 가지 않게
    document.addEventListener("visibilitychange", onShow); // 숨겨도 묻는 화면도 다시 보이면 바로
    if (focus) window.addEventListener("focus", onShow);
    return () => {
      alive = false;
      clearTimeout(timer);
      nowRef.current = () => {};
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", onShow);
    };
  }, [enabled, hidden, focus, wait, ms, key]);

  return useCallback(() => nowRef.current(), []);
}

/** value 가 ms 동안 바뀌지 않으면 그 값 — 글자를 칠 때마다 서버에 묻지 않게(찾기 칸) */
export function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
