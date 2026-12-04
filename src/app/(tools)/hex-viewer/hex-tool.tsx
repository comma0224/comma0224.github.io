"use client";

import { useState } from "react";
import { CopyRows } from "@/components/kit/copy-rows";
import { FileButton } from "@/components/kit/file-button";
import { Pagination } from "@/components/pagination";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { bytes as size, num } from "@/lib/format";
import { detect, dump, PAGE } from "./hex";

interface Loaded { file: File; kind: string; page: number; bytes: Uint8Array }

export function HexTool() {
  const [data, setData] = useState<Loaded | null>(null);

  async function load(file: File, page: number) {
    try {
      const bytes = new Uint8Array(await file.slice(page * PAGE, (page + 1) * PAGE).arrayBuffer());
      setData((d) => ({ file, page, bytes, kind: d?.file === file ? d.kind : detect(bytes.subarray(0, 16)) }));
    } catch {
      toast("파일을 읽지 못했어요..", "danger");
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.file.size / PAGE)) : 0;

  return (
    <Section title="파일" action={<FileButton label={data ? "다른 파일" : "파일"} onFile={(f) => f && void load(f, 0)} />}>
      {!data ? (
        <EmptyState />
      ) : (
        <>
          <CopyRows rows={[["이름", data.file.name], ["크기", `${size(data.file.size)} (${num(data.file.size)}바이트)`], ["형식", data.kind]]} />
          {data.bytes.length ? (
            <pre className="max-h-[32rem] overflow-auto rounded-md border p-group font-mono text-xs leading-5">{dump(data.bytes, data.page * PAGE)}</pre>
          ) : (
            <EmptyState />
          )}
          {pages > 1 && <Pagination page={data.page + 1} totalPages={pages} onChange={(p) => void load(data.file, p - 1)} />}
        </>
      )}
    </Section>
  );
}
