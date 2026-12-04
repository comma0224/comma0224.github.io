"use client";

import { Upload } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** 파일을 끌어다 놓거나 눌러 고르는 칸 — accept 에 맞지 않는 파일은 그대로 넘기고 받는 쪽이 거른다 */
export function FileDrop({ accept, multiple, onFiles, children, className }: {
  accept?: string; multiple?: boolean; onFiles: (files: File[]) => void; children?: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <button
      type="button"
      onClick={() => ref.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
      className={cn(
        "flex min-h-40 w-full flex-col items-center justify-center gap-inline rounded-md border border-dashed p-group text-sm text-muted-foreground transition-colors hover:border-primary-text hover:text-primary-text",
        over && "border-primary-text bg-primary-soft text-primary-text",
        className,
      )}
    >
      <Upload aria-hidden className="size-6" />
      {children ?? "파일 놓기 · 고르기"}
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
    </button>
  );
}

/** 붙여 넣기(Ctrl+V)로 받은 파일 — kind 로 시작하는 형식(image/ 등)만 */
export function usePastedFile(kind: string, onFile: (f: File) => void) {
  const handle = useEffectEvent((e: ClipboardEvent) => {
    const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith(kind));
    if (file) onFile(file);
  });
  useEffect(() => {
    const h = (e: ClipboardEvent) => handle(e);
    window.addEventListener("paste", h);
    return () => window.removeEventListener("paste", h);
  }, []);
}
