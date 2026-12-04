"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { shuffle } from "@/lib/random";

type Mode = "pick" | "shuffle" | "team";
const MODES = [
  { value: "pick", label: "뽑기" },
  { value: "shuffle", label: "순서 섞기" },
  { value: "team", label: "팀 나누기" },
] as const;
const MAX_RANGE = 10_000;

type Result = { mode: "pick" | "shuffle"; items: string[] } | { mode: "team"; teams: string[][] };

function resultText(result: Result | null) {
  if (!result) return "";
  if (result.mode === "team") return result.teams.map((t, i) => `${i + 1}팀: ${t.join(", ")}`).join("\n");
  return result.items.map((item, i) => `${i + 1}. ${item}`).join("\n");
}

export function PickerTool() {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<Mode>("pick");
  const [count, setCount] = useState(1);
  const [teams, setTeams] = useState(2);
  const [range, setRange] = useState<[number, number]>([1, 10]);
  const [result, setResult] = useState<Result | null>(null);

  const items = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const ready = items.length >= (mode === "pick" ? 1 : 2);

  function run() {
    const mixed = shuffle(items);
    if (mode === "pick") setResult({ mode, items: mixed.slice(0, Math.min(items.length, count)) });
    else if (mode === "shuffle") setResult({ mode, items: mixed });
    else {
      // 돌아가며 한 명씩 — 도는 팀 순서도 섞어서 남는 사람을 받는 팀이 늘 1팀부터가 아니게
      const n = Math.min(items.length, teams);
      const order = shuffle(Array.from({ length: n }, (_, t) => t));
      const list: string[][] = Array.from({ length: n }, () => []);
      mixed.forEach((name, i) => list[order[i % n]].push(name));
      setResult({ mode, teams: list });
    }
  }

  const [from, to] = range;
  const rangeOk = from <= to && to - from < MAX_RANGE;

  return (
    <Columns>
      <Section title="후보" action={<Button size="sm" variant="ghost" disabled={!text} onClick={() => setText("")}>지우기</Button>}>
        <Textarea
          aria-label="후보"
          rows={10}
          value={text}
          placeholder={"한 줄에 하나씩\n김콤마\n이도구"}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && ready) {
              e.preventDefault();
              run();
            }
          }}
        />
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <span className="text-muted-foreground">{items.length}개</span>
          <span className="ml-auto flex flex-wrap items-center gap-inline">
            <IntInput aria-label="시작 숫자" min={-1_000_000} max={1_000_000} value={from} onChange={(v) => setRange([v, to])} />
            ~
            <IntInput aria-label="끝 숫자" min={-1_000_000} max={1_000_000} value={to} onChange={(v) => setRange([from, v])} />
            <Button size="sm" variant="outline" disabled={!rangeOk} onClick={() => setText(Array.from({ length: to - from + 1 }, (_, i) => String(from + i)).join("\n"))}>숫자 채우기</Button>
          </span>
        </div>
      </Section>

      <Section title="결과" action={<CopyButton text={resultText(result)} />}>
        <Segmented label="방식" options={MODES} value={mode} onChange={setMode} />
        <div className="flex flex-wrap items-center gap-inline text-sm">
          {mode === "pick" && <label className="flex items-center gap-inline"><IntInput aria-label="뽑을 개수" min={1} max={MAX_RANGE} value={count} onChange={setCount} />개</label>}
          {mode === "team" && <label className="flex items-center gap-inline"><IntInput aria-label="팀 수" min={2} max={100} value={teams} onChange={setTeams} />팀</label>}
          <Button size="sm" disabled={!ready} onClick={run}>{MODES.find((m) => m.value === mode)!.label}</Button>
        </div>
        {!result ? (
          <EmptyState />
        ) : result.mode === "team" ? (
          <div className="grid gap-inline @md:grid-cols-2">
            {result.teams.map((team, i) => (
              <div key={i} className="flex flex-col gap-tight rounded-md border p-inline">
                <h3 className="text-sm font-medium">{i + 1}팀 <span className="text-xs font-normal text-muted-foreground">{team.length}명</span></h3>
                <p className="text-sm break-all">{team.join(", ")}</p>
              </div>
            ))}
          </div>
        ) : (
          <ol className="flex flex-col gap-tight">
            {result.items.map((item, i) => (
              <li key={i} className="flex items-center gap-inline rounded-md border px-inline py-tight text-sm">
                <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                <span className="break-all">{item}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </Columns>
  );
}
