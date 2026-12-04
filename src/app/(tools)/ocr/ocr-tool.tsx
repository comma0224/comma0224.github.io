"use client";

import { ScanText } from "lucide-react";
import { useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { Pick } from "@/components/kit/pick";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const MAX_BYTES = 30 * 1024 * 1024;
// tesseract 언어 코드 — 여러 개는 +
const LANGS = [
  { value: "kor+eng", label: "한국어 + 영어" }, { value: "eng", label: "영어" }, { value: "jpn+eng", label: "일본어 + 영어" },
  { value: "chi_sim+eng", label: "중국어(간체) + 영어" }, { value: "chi_tra+eng", label: "중국어(번체) + 영어" },
];
const STATUS: Record<string, string> = {
  "loading tesseract core": "인식기 내려받는 중", "initializing tesseract": "인식기 준비 중", "loading language traineddata": "언어 자료 내려받는 중",
  "initializing api": "인식기 준비 중", "recognizing text": "글자 읽는 중",
};

export function OcrTool() {
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [lang, setLang] = useState("kor+eng");
  const [job, setJob] = useState<{ status: string; progress: number } | null>(null);
  const [text, setText] = useState("");
  const current = useRef<File | null>(null); // 읽는 동안 다른 사진을 고르면 그 결과는 버린다

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("이미지 파일만 읽을 수 있어요..", "warning");
    if (file.size > MAX_BYTES) return toast("30MB 이하 이미지만 읽을 수 있어요..", "warning");
    // 확장자만 이미지인 파일은 인식기가 '연결' 오류처럼 실패해서 먼저 열어 본다
    try { (await createImageBitmap(file)).close(); } catch { return toast("이미지를 열지 못했어요..", "danger"); }
    if (image) URL.revokeObjectURL(image.url);
    current.current = file;
    setImage({ url: URL.createObjectURL(file), file });
    setText("");
  }
  usePastedFile("image/", (f) => void pick(f));

  async function recognize() {
    if (!image || job) return;
    setJob({ status: "인식기 내려받는 중", progress: 0 });
    const file = image.file;
    let worker: import("tesseract.js").Worker | null = null;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker(lang, 1, { logger: (m) => setJob({ status: STATUS[m.status] ?? "준비 중", progress: m.progress }) });
      const { data } = await worker.recognize(file);
      if (current.current !== file) return;
      setText(data.text.trim());
      if (!data.text.trim()) toast("읽은 글자가 없어요.. 글자가 크고 선명한 사진으로 해 주세요", "warning");
    } catch {
      if (current.current === file) toast("글자를 읽지 못했어요.. 인터넷 연결을 확인하고 다시 해 주세요", "danger");
    } finally {
      void worker?.terminate();
      setJob(null);
    }
  }

  return (
    <Columns>
      <Section title="사진" action={image && <FileButton accept="image/*" label="다른 사진" onFile={(f) => void pick(f)} />}>
        {image ? (
          <div className="flex justify-center rounded-md border p-group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt="고른 사진" className="max-h-96 max-w-full object-contain" />
          </div>
        ) : <FileDrop accept="image/*" onFiles={([f]) => void pick(f)}>사진 놓기 · 고르기 · 붙여 넣기</FileDrop>}
        <div className="flex flex-wrap items-center gap-inline">
          <Pick aria-label="언어" value={lang} options={LANGS} onChange={setLang} disabled={!!job} className="w-48" />
          <Button disabled={!image || !!job} onClick={recognize}><ScanText />{job ? "읽는 중" : "글자 읽기"}</Button>
        </div>
        {job && (
          <div className="flex flex-col gap-tight">
            <span className="text-xs text-muted-foreground tabular-nums">{job.status} {Math.round(job.progress * 100)}%</span>
            <ProgressBar value={job.progress} label={job.status} />
          </div>
        )}
      </Section>
      <Section title="글자" action={<CopyButton text={text} />}>
        <Textarea aria-label="읽은 글자" rows={16} value={text} onChange={(e) => setText(e.target.value)} />
      </Section>
    </Columns>
  );
}
