"use client";

import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Chip, ChipRow } from "@/components/maple/chip";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { localValue, readStrings } from "@/lib/local-value";
import { build, TEMPLATES } from "./templates";

const KINDS = ["언어·프레임워크", "도구", "운영체제"] as const;
const store = localValue<string[]>("gitignore-generator:keys", ["node", "env", "macos", "windows"], (v) => readStrings(v)?.filter((k) => TEMPLATES.some((t) => t.key === k)));

export function GitignoreTool() {
  const keys = store.use();
  const toggle = (k: string) => store.set(keys.includes(k) ? keys.filter((x) => x !== k) : [...keys, k]);
  const text = build(keys);

  return (
    <Columns>
      <Section title="고르기" action={keys.length > 0 && <Button size="sm" variant="ghost" onClick={() => store.set([])}>모두 끄기</Button>}>
        {KINDS.map((kind) => (
          <ChipRow key={kind} label={kind}>
            {TEMPLATES.filter((t) => t.kind === kind).map((t) => <Chip key={t.key} on={keys.includes(t.key)} onClick={() => toggle(t.key)}>{t.label}</Chip>)}
          </ChipRow>
        ))}
      </Section>
      <Section
        title=".gitignore"
        action={text && (
          <span className="flex gap-tight">
            <CopyButton text={text} />
            <Button size="sm" variant="outline" onClick={() => download(text, ".gitignore")}>받기</Button>
          </span>
        )}
      >
        {text ? <pre className="max-h-[560px] overflow-auto rounded-md border p-group font-mono text-xs">{text}</pre> : <EmptyState />}
      </Section>
    </Columns>
  );
}
