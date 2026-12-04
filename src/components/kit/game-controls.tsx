"use client";

import { type Dispatch, type SetStateAction, useEffect } from "react";
import { Button } from "@/components/ui/button";

// 움직이는 게임(스네이크·벽돌깨기·점프 달리기·블록 쌓기)이 같이 쓰는 것

/** 진행 중·멈춤이 있는 게임 상태 — 도구마다 'over'·'won' 등을 더해 쓴다 */
type GameStatus = "ready" | "playing" | "paused" | (string & {});

/** 다른 탭으로 가거나 화면을 떠나면 멈춤 */
export function usePauseOnHide<S extends GameStatus>(setStatus: Dispatch<SetStateAction<S>>) {
  useEffect(() => {
    const pause = (s: S) => (s === "playing" ? ("paused" as S) : s);
    const onHide = () => document.hidden && setStatus(pause);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      setStatus(pause);
    };
  }, [setStatus]);
}

/** 구획 제목 줄 버튼 — 멈추기/계속하기(진행 중·멈춤일 때만) + 시작/새 게임 */
export function GameActions({ status, setStatus, onStart }: { status: GameStatus; setStatus: (s: "playing" | "paused") => void; onStart: () => void }) {
  return (
    <div className="flex items-center gap-inline">
      {(status === "playing" || status === "paused") && (
        <Button size="sm" variant="ghost" onClick={() => setStatus(status === "playing" ? "paused" : "playing")}>{status === "playing" ? "멈추기" : "계속하기"}</Button>
      )}
      <Button size="sm" variant={status === "playing" ? "outline" : "default"} onClick={onStart}>{status === "ready" ? "시작" : "새 게임"}</Button>
    </div>
  );
}

/** 판 위에 겹치는 한 줄 안내(시작 전·멈춤·끝) */
export function BoardMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <span className="rounded-md border bg-background px-group py-inline text-sm font-medium">{children}</span>
    </div>
  );
}

/** 캔버스에 쓸 토큰 색 — 캔버스는 CSS 변수를 못 써서 그때 값을 읽는다 */
export function tokenColor() {
  const css = getComputedStyle(document.documentElement);
  return (name: string) => css.getPropertyValue(`--color-${name}`).trim();
}
