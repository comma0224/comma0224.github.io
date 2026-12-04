"use client";

import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { FIELDS, type Format, generate, type Key, serialize } from "./fake";

const FORMATS = [{ value: "json", label: "JSON" }, { value: "csv", label: "CSV" }, { value: "sql", label: "SQL" }] as const;

export function FakeTool() {
  const [keys, setKeys] = useState<Key[]>(["id", "name", "gender", "birth", "phone", "email"]);
  const [count, setCount] = useState(10);
  const [format, setFormat] = useState<Format>("json");
  const [table, setTable] = useState("users");
  const [rows, setRows] = useState<ReturnType<typeof generate>>([]);

  // 난수는 브라우저에서만(미리 굽는 HTML 과 어긋나지 않게)
  useEffect(() => {
    const id = setTimeout(() => setRows(generate(10)));
    return () => clearTimeout(id);
  }, []);

  const ordered = FIELDS.map((f) => f.key).filter((k) => keys.includes(k));
  const output = serialize(rows, ordered, format, table);

  return (
    <Columns>
      <Section title="항목">
        <div className="grid grid-cols-2 gap-inline">
          {FIELDS.map((f) => (
            <Check key={f.key} checked={keys.includes(f.key)} onChange={(on) => setKeys(on ? [...keys, f.key] : keys.filter((k) => k !== f.key))}>
              {f.label}
            </Check>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-inline">
          <IntInput aria-label="개수" min={1} max={1000} value={count} onChange={setCount} />
          <span className="text-sm text-muted-foreground">개</span>
          <Button size="sm" onClick={() => setRows(generate(count))}>만들기</Button>
        </div>
      </Section>

      <Section
        title="결과"
        action={
          <div className="flex gap-tight">
            <Button size="sm" variant="ghost" disabled={!output} onClick={() => download(output, `fake-data.${format}`)}>저장</Button>
            <CopyButton text={output} />
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-inline">
          <Segmented label="형식" options={FORMATS} value={format} onChange={setFormat} />
          {format === "sql" && <Input aria-label="테이블 이름" className="h-8 w-32 font-mono" value={table} onChange={(e) => setTable(e.target.value)} />}
        </div>
        <Textarea aria-label="결과" rows={14} readOnly spellCheck={false} className="font-mono" value={output} />
      </Section>
    </Columns>
  );
}
