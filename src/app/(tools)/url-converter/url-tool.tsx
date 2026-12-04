"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { CopyButton } from "@/components/kit/copy-button";
import { CopyRows } from "@/components/kit/copy-rows";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Section } from "@/components/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { convert, readUrl, urlParts, type Mode } from "./url";

const MODES = [
  { value: "encode", label: "인코딩" },
  { value: "decode", label: "디코딩" },
] as const;

// 옛 'URL 분석기'를 합쳤다 — 넣은 글이 주소면 구성·쿼리를 같이 보여 준다
export function UrlTool() {
  const [mode, setMode] = useState<Mode>("encode");
  const [input, setInput] = useState("");
  const [whole, setWhole] = useState(false);
  const [plus, setPlus] = useState(false);

  const result = runConvert(input, (v) => convert(v, mode, whole, plus));
  const url = readUrl(mode === "decode" ? result.output : input) ?? readUrl(input);
  const params = url ? [...url.searchParams] : [];

  return (
    <div className="flex flex-col gap-group">
      <TextConverter
        head={<Segmented label="방식" options={MODES} value={mode} onChange={setMode} />}
        input={input}
        onInput={setInput}
        result={result}
        placeholder="https://comma.rest/search?q=%EC%BD%A4%EB%A7%88&page=2#top"
        onSwap={() => { setInput(result.output); setMode(mode === "encode" ? "decode" : "encode"); }}
        options={
          <>
            <Check checked={whole} onChange={setWhole}>주소 전체</Check>
            <Check checked={plus} onChange={setPlus}>공백 ↔ +</Check>
          </>
        }
      />
      {url && (
        <Section title="주소 구성">
          <CopyRows rows={urlParts(url)} />
        </Section>
      )}
      {params.length > 0 && (
        <Section title={`쿼리 ${params.length}개`} action={<CopyButton label="JSON 복사" text={JSON.stringify(Object.fromEntries(params), null, 2)} />}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>이름</TableHead>
                <TableHead>값</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {params.map(([k, v], i) => (
                <TableRow key={i}>
                  <TableCell className="font-mono whitespace-nowrap">{k}</TableCell>
                  <TableCell className="font-mono break-all whitespace-normal">{v || <span className="text-muted-foreground">(빈 값)</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      )}
    </div>
  );
}
