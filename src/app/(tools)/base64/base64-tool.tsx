"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { FileButton } from "@/components/kit/file-button";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { toast } from "@/components/toast";
import { num } from "@/lib/format";
import { bytesToBase64, decodeText, encodeText } from "./base64";

type Mode = "encode" | "decode";
const MODES = [
  { value: "encode", label: "인코딩" },
  { value: "decode", label: "디코딩" },
] as const;
const MAX_FILE = 10 * 1024 * 1024; // 결과 글자가 1.33배라 이보다 크면 입력칸이 버벅인다

export function Base64Tool() {
  const [mode, setMode] = useState<Mode>("encode");
  const [input, setInput] = useState("");
  const [urlSafe, setUrlSafe] = useState(false);
  const [noPad, setNoPad] = useState(false);
  const [file, setFile] = useState<{ name: string; type: string; bytes: Uint8Array } | null>(null);
  const [dataUrl, setDataUrl] = useState(false);
  // data URL 은 표준 Base64(+/ 와 =)만 받아 두 선택을 쓰지 않는다
  const asDataUrl = !!file && dataUrl;

  const result = file
    ? { output: asDataUrl ? `data:${file.type};base64,${bytesToBase64(file.bytes)}` : bytesToBase64(file.bytes, urlSafe, noPad) }
    : runConvert(input, (v) => (mode === "encode" ? encodeText(v, urlSafe, noPad) : decodeText(v)));

  async function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_FILE) return toast("10MB 아래 파일만 바꿀 수 있어요..", "warning");
    setFile({ name: f.name, type: f.type || "application/octet-stream", bytes: new Uint8Array(await f.arrayBuffer()) });
    setInput("");
  }

  return (
    <TextConverter
      head={<Segmented label="방식" options={MODES} value={mode} onChange={(m) => { setMode(m); setFile(null); }} />}
      input={input}
      onInput={(v) => { setInput(v); setFile(null); }}
      result={result}
      placeholder={file ? `${file.name} (${num(file.bytes.length)}바이트)` : undefined}
      onSwap={file ? undefined : () => { setInput(result.output); setMode(mode === "encode" ? "decode" : "encode"); }}
      options={
        mode === "encode" && (
          <>
            <Check checked={urlSafe} onChange={setUrlSafe}>URL-safe</Check>
            <Check checked={noPad} onChange={setNoPad}>= 빼기</Check>
            {file && <Check checked={dataUrl} onChange={setDataUrl}>data URL</Check>}
            <FileButton className="ml-auto" onFile={(f) => void pick(f)} />
          </>
        )
      }
    />
  );
}
