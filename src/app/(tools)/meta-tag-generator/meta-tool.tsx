"use client";

import { useState } from "react";
import { Field } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { build, LIMITS, type Meta } from "./meta";

const CARDS = [{ value: "summary_large_image", label: "큰 이미지" }, { value: "summary", label: "작은 이미지" }] as const;

export function MetaTool() {
  const [m, setM] = useState<Meta>({ title: "", description: "", url: "", image: "", siteName: "", card: "summary_large_image" });
  const set = <K extends keyof Meta>(key: K, v: Meta[K]) => setM({ ...m, [key]: v });
  const code = build(m);
  const count = (key: "title" | "description") => {
    const n = m[key].trim().length;
    return <span className={cn("text-xs tabular-nums", n > LIMITS[key] ? "text-warning" : "text-muted-foreground")}>{n} / {LIMITS[key]}</span>;
  };

  return (
    <Columns>
      <Section title="페이지">
        <div className="flex flex-col gap-tight">
          <Field label="제목" value={m.title} placeholder="COMMA 도구" onChange={(e) => set("title", e.target.value)} />
          {count("title")}
        </div>
        <label className="flex flex-col gap-tight text-sm">
          <span className="font-medium">설명</span>
          <Textarea rows={3} value={m.description} onChange={(e) => set("description", e.target.value)} />
          {count("description")}
        </label>
        <Field label="페이지 주소" type="url" className="font-mono" value={m.url} placeholder="https://example.com/page" onChange={(e) => set("url", e.target.value)} />
        <Field label="대표 이미지 주소" type="url" className="font-mono" value={m.image} placeholder="https://example.com/og.png" onChange={(e) => set("image", e.target.value)} />
        <Field label="사이트 이름" value={m.siteName} placeholder="COMMA" onChange={(e) => set("siteName", e.target.value)} />
        <Segmented label="공유 카드" options={CARDS} value={m.card} onChange={(v) => set("card", v)} />
      </Section>
      <Section title="태그" action={<CopyButton text={code} />}>
        <Textarea aria-label="메타 태그" rows={18} readOnly spellCheck={false} className="font-mono text-xs" value={code} />
      </Section>
    </Columns>
  );
}
