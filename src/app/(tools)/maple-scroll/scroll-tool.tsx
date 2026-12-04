"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { ReturnView } from "./return-view";
import { TraceView } from "./trace-view";

type Mode = "trace" | "return";
const MODES = [{ value: "trace", label: "주흔작" }, { value: "return", label: "리턴작" }] as const;

/** 주흔작(작·순백·이노센트 정책) / 리턴작(놀긍 + 리턴 스크롤) — 방식 고르기는 각 화면 첫 구획에. 둘 다 그려 두고 하나만 보여 방식을 오가도 넣은 값이 남는다 */
export function ScrollTool() {
  const [mode, setMode] = useState<Mode>("trace");
  const modes = <Segmented label="강화 방식" options={MODES} value={mode} onChange={setMode} />;
  return (
    <>
      <div className={mode === "trace" ? "contents" : "hidden"}><TraceView modes={modes} /></div>
      <div className={mode === "return" ? "contents" : "hidden"}><ReturnView modes={modes} /></div>
    </>
  );
}
