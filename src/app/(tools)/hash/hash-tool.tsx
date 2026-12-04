"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { FileButton } from "@/components/kit/file-button";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toBase64, toHex } from "@/lib/bytes";
import { num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ALGORITHMS, digest, normalizeHex, type Algorithm } from "./hash";

const MAX_FILE = 200 * 1024 * 1024;
type Hashes = Partial<Record<Algorithm, Uint8Array>>;

export function HashTool() {
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [key, setKey] = useState("");
  const [base64, setBase64] = useState(false);
  const [upper, setUpper] = useState(false);
  const [expected, setExpected] = useState("");
  const [hashes, setHashes] = useState<Hashes>({});

  // 파일은 고를 때 한 번만 읽는다 — 키를 바꿀 때마다 큰 파일을 다시 읽지 않게
  const fileData = useMemo(() => file?.arrayBuffer(), [file]);

  // 입력·파일·키가 바뀌면 다시 계산 — 늦게 끝난 앞 계산은 버리고 MD5 는 계산도 멈춘다
  useEffect(() => {
    const ctrl = new AbortController();
    const source = fileData ? fileData.then((b) => new Uint8Array(b)) : Promise.resolve(input ? new TextEncoder().encode(input) : null);
    void source.then(async (data) => {
      if (!data) return setHashes({});
      const pairs = await Promise.all(ALGORITHMS.map(async (a) => [a, await digest(a, data, key, ctrl.signal)] as const));
      if (!ctrl.signal.aborted) setHashes(Object.fromEntries(pairs));
    }).catch(() => {}); // 멈춘 계산
    return () => ctrl.abort();
  }, [input, fileData, key]);

  const show = (h: Uint8Array) => (base64 ? toBase64(h) : upper ? toHex(h).toUpperCase() : toHex(h));
  const want = expected.trim();
  const matchOf = (h: Uint8Array) => !!want && (normalizeHex(want) === toHex(h) || want === toBase64(h));
  const anyMatch = ALGORITHMS.some((a) => hashes[a] && matchOf(hashes[a]));

  function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_FILE) return toast("200MB 아래 파일만 계산할 수 있어요..", "warning");
    setFile(f);
    setInput("");
  }

  return (
    <Columns>
      <Section title="입력">
        <Textarea
          aria-label="입력"
          rows={8}
          spellCheck={false}
          className="font-mono"
          value={input}
          placeholder={file ? `${file.name} (${num(file.size)}바이트)` : undefined}
          onChange={(e) => { setInput(e.target.value); setFile(null); }}
        />
        <label className="flex flex-col gap-tight text-sm">
          <span className="font-medium">HMAC 키</span>
          <Input className="h-9 font-mono" spellCheck={false} autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        <div className="flex flex-wrap items-center gap-x-group gap-y-inline">
          <Check checked={base64} onChange={setBase64}>Base64</Check>
          {!base64 && <Check checked={upper} onChange={setUpper}>대문자</Check>}
          <div className="ml-auto flex gap-tight">
            {file && <Button size="sm" variant="ghost" onClick={() => setFile(null)}>파일 빼기</Button>}
            <FileButton onFile={pick} />
          </div>
        </div>
      </Section>
      <Section title={key ? "HMAC" : "해시"}>
        <ul className="flex flex-col gap-inline">
          {ALGORITHMS.map((a) => {
            const h = hashes[a];
            const hit = h && matchOf(h);
            return (
              <li key={a} className={cn("flex flex-col gap-tight rounded-md border p-inline", hit && "border-primary-text bg-primary-soft")}>
                <div className="flex items-center gap-inline">
                  <span className="text-sm font-medium">{a}</span>
                  {hit && <Badge>같음</Badge>}
                  <span className="ml-auto">
                    <CopyButton text={h ? show(h) : ""} />
                  </span>
                </div>
                <code className="min-h-5 font-mono text-xs break-all">{h ? show(h) : ""}</code>
              </li>
            );
          })}
        </ul>
        <label className="flex flex-col gap-tight text-sm">
          <span className="font-medium">비교</span>
          <Input className="h-9 font-mono" spellCheck={false} value={expected} onChange={(e) => setExpected(e.target.value)} />
        </label>
        {want && Object.keys(hashes).length > 0 && !anyMatch && <p className="text-sm text-danger">같은 값이 없어요..</p>}
      </Section>
    </Columns>
  );
}
