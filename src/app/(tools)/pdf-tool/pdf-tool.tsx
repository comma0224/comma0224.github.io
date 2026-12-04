"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { FromImages } from "./from-images";
import { Merge } from "./merge";
import { Split } from "./split";
import { ToImages } from "./to-images";

const MODES = [{ value: "merge", label: "합치기" }, { value: "split", label: "나누기" }, { value: "from-images", label: "이미지→PDF" }, { value: "to-images", label: "PDF→이미지" }] as const;
type Mode = (typeof MODES)[number]["value"];

export function PdfTool() {
  const [mode, setMode] = useState<Mode>("merge");
  return (
    <div className="flex flex-col gap-group">
      <Segmented label="할 일" value={mode} options={MODES} onChange={setMode} />
      {/* 바꿔도 고른 파일이 남게 모두 두고 숨긴다 */}
      <div hidden={mode !== "merge"}><Merge /></div>
      <div hidden={mode !== "split"}><Split /></div>
      <div hidden={mode !== "from-images"}><FromImages /></div>
      <div hidden={mode !== "to-images"}><ToImages /></div>
    </div>
  );
}
