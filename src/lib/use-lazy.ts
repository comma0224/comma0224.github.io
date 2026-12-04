"use client";

import { useEffect, useState } from "react";

/** 큰 라이브러리를 필요해질 때(when) 한 번만 불러온다 — 첫 화면이 무거워지지 않게. 실패하면 error */
export function useLazy<T>(load: () => Promise<T>, when: boolean): { lib: T | null; error: boolean } {
  const [state, setState] = useState<{ lib: T | null; error: boolean }>({ lib: null, error: false });
  const needed = when && !state.lib && !state.error;
  useEffect(() => {
    if (!needed) return;
    let live = true;
    load().then(
      (lib) => { if (live) setState({ lib, error: false }); },
      () => { if (live) setState({ lib: null, error: true }); },
    );
    return () => { live = false; };
  }, [needed]); // eslint-disable-line react-hooks/exhaustive-deps -- load 는 늘 같은 import
  return state;
}

export const LOAD_FAILED = "불러오지 못했어요.. 새로고침해 주세요";
