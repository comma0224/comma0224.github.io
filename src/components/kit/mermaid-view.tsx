"use client";

import { useEffect, useId, useState } from "react";
import { Notice } from "@/components/kit/notice";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { canvasBlob } from "@/lib/image";

// Mermaid 그림(머메이드·ERD 생성기) — mermaid 는 처음 그릴 때 한 번만 불러온다(1MB 쯤)
type Mermaid = typeof import("mermaid").default;
let loading: Promise<Mermaid> | null = null;

export function loadMermaid() {
  loading ??= import("mermaid").then(({ default: mermaid }) => {
    // 간트는 그리는 순간의 숨은 상자 폭으로 그려져 글자가 아주 작아진다 → 폭을 정해 두고 넓으면 상자 안에서 가로 스크롤
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", fontFamily: "inherit", gantt: { useWidth: 640, useMaxWidth: false } });
    return mermaid;
  });
  return loading;
}

// SVG → PNG(2배 크기, 흰 바탕)
async function svgToPng(svg: string): Promise<Blob> {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  const box = doc.getAttribute("viewBox")?.split(/\s+/).map(Number);
  const width = box?.[2] || 800;
  const height = box?.[3] || 600;
  doc.setAttribute("width", String(width));
  doc.setAttribute("height", String(height));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(doc))}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvasBlob(canvas);
}

export interface MermaidResult { code: string; svg: string; error: string }

/** Mermaid 코드 → 그림(입력이 바뀌면 0.3초 쉬고 다시). 틀린 동안에도 마지막 그림은 남긴다 */
export function useMermaid(code: string) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [result, setResult] = useState<MermaidResult | null>(null);
  useEffect(() => {
    if (!code.trim()) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const mermaid = await loadMermaid();
        const { svg } = await mermaid.render(`mmd${id}`, code);
        if (!cancelled) setResult({ code, svg, error: "" });
      } catch (e) {
        document.getElementById(`dmmd${id}`)?.remove(); // 실패하면 mermaid 가 남기는 오류 그림 정리
        const message = e instanceof Error ? e.message.split("\n").slice(0, 3).join(" ") : "";
        if (!cancelled) setResult((prev) => ({ code, svg: prev?.svg ?? "", error: message }));
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, id]);
  return code.trim() ? result : null;
}

export function MermaidActions({ svg, name }: { svg: string; name: string }) {
  return (
    <>
      <Button size="sm" variant="outline" disabled={!svg} onClick={() => download(new Blob([svg], { type: "image/svg+xml" }), `${name}.svg`)}>SVG</Button>
      <Button size="sm" variant="outline" disabled={!svg}
        onClick={() => svgToPng(svg).then((blob) => download(blob, `${name}.png`)).catch(() => toast("PNG 로 저장하지 못했어요..", "danger"))}>
        PNG
      </Button>
    </>
  );
}

export function MermaidView({ result }: { result: MermaidResult | null }) {
  if (!result) return null;
  return (
    <>
      {result.svg ? (
        // 그림은 늘 흰 바탕 — mermaid 기본 테마 색이 어두운 화면에서도 같게 보이게
        <div className="overflow-auto rounded-md border bg-white p-group">
          {/* securityLevel strict — 스크립트·링크 동작을 지운 SVG */}
          <div className="w-full [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full [&_svg[aria-roledescription=gantt]]:max-w-none" dangerouslySetInnerHTML={{ __html: result.svg }} />
        </div>
      ) : (
        <EmptyState title="그림을 그리지 못했어요.." />
      )}
      {result.error && <Notice variant="danger">문법 오류: {result.error}</Notice>}
    </>
  );
}
