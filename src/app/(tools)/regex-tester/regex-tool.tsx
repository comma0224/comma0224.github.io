"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { inlineWorker } from "@/lib/inline-worker";
import { regexWorker, type RegexMatch, type RegexRequest, type RegexResponse } from "./regex-worker";

const FLAGS = [
  { flag: "g", desc: "전체 — 처음 하나가 아니라 모두 찾기" },
  { flag: "i", desc: "대소문자 무시" },
  { flag: "m", desc: "여러 줄 — ^·$ 가 줄마다" },
  { flag: "s", desc: "줄바꿈 포함 — . 이 줄바꿈에도" },
  { flag: "u", desc: "유니코드 — 이모지를 한 글자로, \\p{…}" },
];
const PRESETS = [
  { label: "이메일", pattern: "[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+" },
  { label: "휴대폰", pattern: "01[016789]-?\\d{3,4}-?\\d{4}" },
  { label: "URL", pattern: "https?:\\/\\/[^\\s]+" },
  { label: "숫자", pattern: "-?\\d+(\\.\\d+)?" },
  { label: "한글", pattern: "[가-힣]+" },
];
const SAMPLE = `문의: help@comma.rest, 010-1234-5678
홈페이지 https://comma.rest 방문자 1,024명 (어제 +3.5%)`;
const TIMEOUT = 1000; // 이 안에 안 끝나면 Worker 를 끝낸다
const ON = "aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text";

type Result = { key: string } & ({ matches: RegexMatch[]; total: number; replaced: string } | { error: string });

export function RegexTool() {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");
  const [replacement, setReplacement] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const worker = useRef<Worker | null>(null);

  const key = JSON.stringify([pattern, flags, text, replacement]);
  const current = pattern && result?.key === key ? result : null;

  // 적기를 멈추면 Worker 에서 — 시간 안에 안 끝나면 Worker 를 끝내고 다음에 새로 만든다
  useEffect(() => {
    if (!pattern) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      const w = (worker.current ??= inlineWorker(regexWorker));
      const id = Date.now();
      w.onmessage = (e: MessageEvent<RegexResponse>) => {
        if (e.data.id !== id) return;
        clearTimeout(timeout);
        setResult({ key, ...e.data });
      };
      timeout = setTimeout(() => {
        w.terminate();
        worker.current = null;
        setResult({ key, error: "1초 안에 끝나지 않았어요.. 반복이 겹친 패턴((a+)+ 같은)인지 봐 주세요" });
      }, TIMEOUT);
      w.postMessage({ id, pattern, flags, text, replacement } satisfies RegexRequest);
    }, 150);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
    };
  }, [key, pattern, flags, text, replacement]);

  // 화면을 떠나면 Worker 를 끝낸다
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);

  const ok = current && "matches" in current ? current : null;
  const marked: ReactNode[] = [];
  if (ok) {
    let last = 0;
    ok.matches.forEach((m, i) => {
      if (!m.text || m.index < last) return; // 길이 0 인 일치는 칠하지 않는다
      marked.push(text.slice(last, m.index), <mark key={i} className="rounded-sm bg-primary-soft text-primary-text">{m.text}</mark>);
      last = m.index + m.text.length;
    });
    marked.push(text.slice(last));
  }
  const groupCount = ok ? Math.max(0, ...ok.matches.map((m) => m.groups.length)) : 0;
  const toggle = (f: string) => setFlags((cur) => (cur.includes(f) ? cur.replace(f, "") : FLAGS.map((x) => x.flag).filter((x) => cur.includes(x) || x === f).join("")));

  return (
    <Columns>
      <Section title="입력" action={<Button size="sm" variant="ghost" onClick={() => setText(SAMPLE)}>예시</Button>}>
        <div className="flex items-center gap-inline font-mono text-muted-foreground">
          /
          <Input aria-label="정규식" spellCheck={false} className="h-9 font-mono text-foreground" value={pattern} onChange={(e) => setPattern(e.target.value)} />
          /{flags}
        </div>
        <div className="flex flex-wrap items-center gap-tight">
          {FLAGS.map(({ flag, desc }) => (
            <Button key={flag} size="sm" variant="outline" title={desc} aria-label={desc} aria-pressed={flags.includes(flag)} className={`w-8 font-mono ${ON}`} onClick={() => toggle(flag)}>
              {flag}
            </Button>
          ))}
          <span className="ml-auto flex flex-wrap gap-tight">
            {PRESETS.map((p) => (
              <Button key={p.label} size="sm" variant="ghost" onClick={() => setPattern(p.pattern)}>{p.label}</Button>
            ))}
          </span>
        </div>
        <Textarea aria-label="검사할 글" rows={8} spellCheck={false} className="font-mono" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="flex flex-col gap-tight text-sm">
          <span className="font-medium">바꿀 글</span>
          <Input spellCheck={false} className="h-9 font-mono" placeholder="[$1]" value={replacement} onChange={(e) => setReplacement(e.target.value)} />
        </label>
      </Section>
      <Section title="결과" action={ok && <Badge variant={ok.total ? "default" : "outline"}>{ok.total >= 100_000 ? "100,000개 넘게" : `${num(ok.total)}개`}</Badge>}>
        {current && "error" in current && <p className="text-sm text-danger">{current.error}</p>}
        {ok && text && (
          <>
            <div className="max-h-72 overflow-auto rounded-md border p-inline font-mono text-sm break-all whitespace-pre-wrap">{marked}</div>
            {ok.matches.length > 0 && (
              <div className="max-h-72 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>위치</TableHead>
                      <TableHead>일치</TableHead>
                      {Array.from({ length: groupCount }, (_, g) => <TableHead key={g}>${g + 1}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ok.matches.map((m, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{m.index}</TableCell>
                        <TableCell className="font-mono break-all whitespace-normal">{m.text || <span className="text-muted-foreground">(빈 일치)</span>}</TableCell>
                        {Array.from({ length: groupCount }, (_, g) => (
                          <TableCell key={g} className="font-mono break-all whitespace-normal">{m.groups[g] ?? <span className="text-muted-foreground">—</span>}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {replacement && (
              <div className="flex flex-col gap-inline">
                <div className="flex items-center gap-inline">
                  <h3 className="flex-1 text-sm font-medium">바꾼 글</h3>
                  <CopyButton text={ok.replaced} />
                </div>
                <Textarea aria-label="바꾼 글" rows={6} readOnly spellCheck={false} className="font-mono" value={ok.replaced} />
              </div>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
