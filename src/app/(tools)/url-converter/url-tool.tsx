"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { Section } from "@/components/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { convert, queryParams, type Mode } from "./url";

const MODES = [
  { value: "encode", label: "인코딩" },
  { value: "decode", label: "디코딩" },
] as const;

export function UrlTool() {
  const [mode, setMode] = useState<Mode>("encode");
  const [input, setInput] = useState("");
  const [whole, setWhole] = useState(false);
  const [plus, setPlus] = useState(false);

  const result = runConvert(input, (v) => convert(v, mode, whole, plus));
  const params = queryParams(mode === "decode" ? result.output : input, input);

  return (
    <div className="flex flex-col gap-group">
      <TextConverter
        head={<Segmented label="방식" options={MODES} value={mode} onChange={setMode} />}
        input={input}
        onInput={setInput}
        result={result}
        onSwap={() => { setInput(result.output); setMode(mode === "encode" ? "decode" : "encode"); }}
        options={
          <>
            <Check checked={whole} onChange={setWhole}>주소 전체</Check>
            <Check checked={plus} onChange={setPlus}>공백 ↔ +</Check>
          </>
        }
      />
      {params.length > 0 && (
        <Section title="쿼리">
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
                  <TableCell className="font-mono break-all whitespace-normal">{v}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      )}
    </div>
  );
}
