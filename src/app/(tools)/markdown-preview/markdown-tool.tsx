"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Check } from "@/components/form";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { LOAD_FAILED, useLazy } from "@/lib/use-lazy";
import { SAMPLE } from "./sample";

// marked·DOMPurify 는 이 화면에서만 받는다. DOMPurify 는 브라우저 DOM 이 있어야 해서 화면이 뜬 뒤에
async function loadLibs() {
  const [{ marked }, { default: DOMPurify }] = await Promise.all([import("marked"), import("dompurify")]);
  // 링크는 새 탭으로(미리보기에서 눌러도 이 화면을 떠나지 않게)
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("href")) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
  return (md: string, breaks: boolean) => DOMPurify.sanitize(marked.parse(md, { gfm: true, breaks, async: false }), { FORBID_TAGS: ["style"] }); // <style> 은 사이트 모양까지 바꿀 수 있어 뺀다
}

const page = (title: string, html: string) =>
  `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${title.replace(/[<&>]/g, "")}</title>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;

export function MarkdownTool() {
  const [input, setInput] = useState(SAMPLE);
  const [breaks, setBreaks] = useState(true);
  const { lib: render, error } = useLazy(loadLibs, true);
  const html = render && input ? render(input, breaks) : "";
  const title = /^#\s+(.+)$/m.exec(input)?.[1] ?? "document";

  return (
    <Columns>
      <Section title="마크다운" action={<div className="flex gap-tight"><Button size="sm" variant="ghost" disabled={!input} onClick={() => setInput("")}>지우기</Button><Button size="sm" variant="outline" disabled={!input} onClick={() => download(new Blob([input], { type: "text/markdown" }), "document.md")}><Download />.md</Button></div>}>
        <Textarea aria-label="마크다운" rows={24} spellCheck={false} className="font-mono" value={input} onChange={(e) => setInput(e.target.value)} />
        <Check checked={breaks} onChange={setBreaks}>줄바꿈 그대로</Check>
      </Section>
      <Section title="미리보기" action={<div className="flex gap-tight"><CopyButton text={html} label="HTML 복사" /><Button size="sm" variant="outline" disabled={!html} onClick={() => download(new Blob([page(title, html)], { type: "text/html" }), "document.html")}><Download />.html</Button></div>}>
        {error ? <p className="text-sm text-danger">{LOAD_FAILED}</p> : !render ? <Spinner /> : html && <div className="rich-text min-h-64 rounded-md border p-group" dangerouslySetInnerHTML={{ __html: html }} />}
      </Section>
    </Columns>
  );
}
