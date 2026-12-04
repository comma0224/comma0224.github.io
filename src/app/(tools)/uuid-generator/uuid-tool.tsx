"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { generate, type Version } from "./uuid";

const VERSIONS = [
  { value: "v4", label: "v4" },
  { value: "v7", label: "v7" },
] as const;

export function UuidTool() {
  const [version, setVersion] = useState<Version>("v4");
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [hyphen, setHyphen] = useState(true);
  const [ids, setIds] = useState<string[]>([]);
  const [round, setRound] = useState(0);

  // 고른 값이 바뀌거나 '다시'를 누르면 새로 — 난수는 브라우저에서만(미리 구운 HTML 과 어긋나지 않게)
  useEffect(() => {
    const id = setTimeout(() => setIds(generate(version, count, upper, hyphen)));
    return () => clearTimeout(id);
  }, [version, count, upper, hyphen, round]);

  const text = ids.join("\n");
  return (
    <Section title="UUID" action={<Segmented label="버전" options={VERSIONS} value={version} onChange={setVersion} />}>
      <div className="flex flex-wrap items-center gap-x-group gap-y-inline text-sm">
        <label className="flex items-center gap-inline">
          개수
          <IntInput value={count} onChange={setCount} min={1} max={1000} />
        </label>
        <Check checked={upper} onChange={setUpper}>대문자</Check>
        <Check checked={hyphen} onChange={setHyphen}>하이픈(-)</Check>
      </div>
      <Textarea aria-label="결과" rows={Math.min(12, Math.max(5, ids.length))} readOnly spellCheck={false} className="font-mono" value={text} />
      <div className="flex flex-wrap gap-inline">
        <Button size="sm" onClick={() => setRound((r) => r + 1)}>
          <RefreshCw aria-hidden />
          다시
        </Button>
        <CopyButton text={text} />
        <Button size="sm" variant="outline" disabled={!text} onClick={() => download(text, "uuid.txt")}>
          저장
        </Button>
      </div>
    </Section>
  );
}
