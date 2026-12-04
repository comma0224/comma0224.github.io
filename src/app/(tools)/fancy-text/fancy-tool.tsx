"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Textarea } from "@/components/ui/textarea";
import { convert, STYLES } from "./fancy";

export function FancyTool() {
  const [input, setInput] = useState("");
  return (
    <Columns>
      <Section title="입력"><Textarea aria-label="입력" rows={4} value={input} placeholder="Hello COMMA 2026" onChange={(e) => setInput(e.target.value)} /></Section>
      <Section title="결과">{input ? <CopyRows rows={STYLES.map((s) => [s.name, convert(input, s)])} /> : <EmptyState />}</Section>
    </Columns>
  );
}
