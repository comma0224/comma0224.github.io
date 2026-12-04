"use client";

import { useEffect, useState } from "react";
import { IntInput } from "@/components/kit/int-input";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/modal";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import type { ExportFormat } from "./render";

const FORMATS = [
  { value: "png", label: "PNG", ext: "png", mime: "image/png" },
  { value: "jpeg", label: "JPG", ext: "jpg", mime: "image/jpeg" },
  { value: "webp", label: "WEBP", ext: "webp", mime: "image/webp" },
  { value: "ico", label: "ICO", ext: "ico", mime: "image/x-icon" },
] as const;

// 저장 창 — 형식·품질·너비를 고르면 결과 파일을 미리 만들어 용량을 보여 준다. 저장 또는 클립보드 복사(PNG)
export function ExportDialog({ open, onClose, name, size, render }: {
  open: boolean;
  onClose: () => void;
  name: string;
  size: { w: number; h: number };
  render: (format: ExportFormat, quality: number, width: number) => Promise<Blob>;
}) {
  const [format, setFormat] = useState<ExportFormat>("png");
  const [quality, setQuality] = useState(90);
  const [width, setWidth] = useState(0);
  const [result, setResult] = useState<{ key: string; blob: Blob } | null>(null);
  const info = FORMATS.find((f) => f.value === format)!;
  const lossy = format === "jpeg" || format === "webp";
  const w = Math.min(width || size.w, 8192);
  const h = Math.max(1, Math.round((size.h * w) / size.w));
  const key = open ? JSON.stringify([format, lossy ? quality : 0, w, size]) : "";
  const current = result?.key === key ? result : null;

  useEffect(() => {
    if (!key) return;
    let stale = false;
    const t = setTimeout(() => {
      render(format, quality / 100, w)
        .then((blob) => !stale && setResult({ key, blob }))
        .catch(() => !stale && toast("파일을 만들지 못했어요..", "danger"));
    }, 150);
    return () => {
      stale = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key 에 다 들어 있음
  }, [key]);

  async function copy() {
    if (!current) return;
    try {
      const blob = current.blob.type === "image/png" ? current.blob : await render("png", 1, w);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast("복사했어요.");
    } catch {
      toast("복사하지 못했어요..", "danger");
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <ModalHeader title="이미지 저장" />
      <ModalBody>
        <Segmented label="형식" options={FORMATS} value={format} onChange={setFormat} />
        {format !== "ico" && (
          <>
            {lossy && <SliderRow label="품질" min={10} max={100} step={5} unit="%" value={quality} onChange={setQuality} />}
            <label className="flex items-center gap-inline text-sm">
              <span className="w-16 shrink-0 text-muted-foreground">너비</span>
              <IntInput aria-label="너비" min={1} max={8192} value={w} onChange={setWidth} className="w-28" />
              <span className="text-muted-foreground">px</span>
            </label>
          </>
        )}
        <p className="flex items-center gap-inline text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">{format === "ico" ? "16~256px" : `${w}×${h}`}</span>
          {current ? <span>{bytes(current.blob.size)}</span> : <Spinner size="sm" />}
        </p>
        {format === "jpeg" && <Notice variant="info">JPG 는 투명을 지원하지 않아 흰 바탕이 돼요.</Notice>}
        {current && current.blob.type !== info.mime && <Notice>이 브라우저는 {info.label} 저장을 지원하지 않아 {current.blob.type} 로 만들어졌어요..</Notice>}
      </ModalBody>
      <ModalFooter>
        <Button size="sm" variant="outline" disabled={!current || format === "ico"} onClick={() => void copy()}>복사</Button>
        <Button size="sm" disabled={!current} onClick={() => current && download(current.blob, `${name}.${info.ext}`)}>저장</Button>
      </ModalFooter>
    </Modal>
  );
}
