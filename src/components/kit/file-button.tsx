"use client";

import { Upload } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

/** 파일 고르기 버튼 — 숨긴 input 을 연다 */
export function FileButton({ onFile, accept, label = "파일", className }: { onFile: (f: File | undefined) => void; accept?: string; label?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="sm" variant="outline" className={className} onClick={() => ref.current?.click()}>
        <Upload aria-hidden />
        {label}
      </Button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = ""; // 같은 파일을 다시 골라도 불리게
        }}
      />
    </>
  );
}
