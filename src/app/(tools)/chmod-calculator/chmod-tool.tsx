"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { type Mode, parseOctal, parseSymbolic, PRESETS, toOctal, toSymbolic } from "./chmod";

// 넷째 줄은 특수 권한(4자리 숫자의 첫 자리) — 칸(4·2·1)마다 setuid·setgid·sticky
const WHO = ["소유자", "그룹", "그 외", "특수"];
const PERMS = [
  { bit: 4, label: "읽기", special: "setuid" },
  { bit: 2, label: "쓰기", special: "setgid" },
  { bit: 1, label: "실행", special: "sticky" },
];
const START: Mode = [7, 5, 5, 0];

export function ChmodTool() {
  const [mode, setMode] = useState<Mode>(START);
  // 적는 중인 글자 — 맞는 값이 될 때만 mode 를 바꾸고, 다른 곳에서 바꾸면 따라 바뀐다
  const [octal, setOctal] = useState<string | null>(null);
  const [symbolic, setSymbolic] = useState<string | null>(null);
  const value = toOctal(mode);

  const apply = (next: Mode) => {
    setMode(next);
    setOctal(null);
    setSymbolic(null);
  };

  return (
    <Columns>
      <Section title="권한">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-tight text-left font-normal" />
              {PERMS.map((p) => <th key={p.bit} className="py-tight font-normal">{p.label}</th>)}
              <th className="py-tight text-right font-normal">값</th>
            </tr>
          </thead>
          <tbody>
            {WHO.map((who, i) => (
              <tr key={who} className="border-t">
                <td className="py-inline whitespace-nowrap">{who}</td>
                {PERMS.map((p) => (
                  <td key={p.bit} className="py-inline text-center">
                    <label className="inline-flex items-center gap-tight">
                      <Checkbox aria-label={`${who} ${i === 3 ? p.special : p.label}`} checked={!!(mode[i] & p.bit)} onCheckedChange={() => apply(mode.map((n, j) => (j === i ? n ^ p.bit : n)) as Mode)} />
                      {i === 3 && <span className="font-mono text-xs text-muted-foreground">{p.special}</span>}
                    </label>
                  </td>
                ))}
                <td className="py-inline text-right font-mono tabular-nums">{mode[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap gap-inline">
          <Input
            aria-label="숫자"
            inputMode="numeric"
            maxLength={4}
            className="h-8 w-24 font-mono"
            value={octal ?? value}
            onChange={(e) => {
              const m = parseOctal(e.target.value);
              if (m) setMode(m);
              setOctal(e.target.value);
              setSymbolic(null);
            }}
          />
          <Input
            aria-label="기호"
            maxLength={9}
            className="h-8 w-32 font-mono"
            value={symbolic ?? toSymbolic(mode)}
            onChange={(e) => {
              const m = parseSymbolic(e.target.value);
              if (m) setMode(m);
              setSymbolic(e.target.value);
              setOctal(null);
            }}
          />
        </div>
        <div className="flex flex-col gap-tight">
          {PRESETS.map(([v, desc]) => (
            <div key={v} className="flex items-center gap-inline text-sm">
              <Button size="sm" variant="outline" className="w-14 font-mono aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" aria-pressed={value === v} onClick={() => apply(parseOctal(v)!)}>{v}</Button>
              <span className="text-muted-foreground">{desc}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="결과">
        <CopyRows
          rows={[
            ["숫자", value],
            ["기호", toSymbolic(mode)],
            ["명령어", `chmod ${value} 파일`],
            ["폴더 안 모두", `chmod -R ${value} 폴더`],
          ]}
        />
      </Section>
    </Columns>
  );
}
