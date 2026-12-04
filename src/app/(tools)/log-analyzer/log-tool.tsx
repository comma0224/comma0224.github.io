"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { EmptyState, Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { bytes as size, num } from "@/lib/format";
import { inlineWorker } from "@/lib/inline-worker";
import { logWorker, type LogRequest, type LogResponse, type LogSummary, type TopKey } from "./log-worker";

const MAX_FILE = 200 * 1024 * 1024;
const TOPS = [
  { value: "ip", label: "IP" },
  { value: "path", label: "경로" },
  { value: "status", label: "상태 코드" },
  { value: "error", label: "오류 경로" },
  { value: "agent", label: "User-Agent" },
] as const;
const SAMPLE = `203.0.113.7 - - [10/Oct/2026:09:12:01 +0900] "GET / HTTP/2.0" 200 5120 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0"
203.0.113.7 - - [10/Oct/2026:09:12:02 +0900] "GET /calculator HTTP/2.0" 200 8231 "https://example.com/" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0"
198.51.100.23 - - [10/Oct/2026:10:40:11 +0900] "GET /wp-login.php HTTP/1.1" 404 153 "-" "python-requests/2.32"
198.51.100.23 - - [10/Oct/2026:10:40:12 +0900] "GET /.env HTTP/1.1" 404 153 "-" "python-requests/2.32"
192.0.2.44 - - [10/Oct/2026:13:05:40 +0900] "POST /api/upload HTTP/2.0" 502 166 "-" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1"
203.0.113.7 - - [10/Oct/2026:21:30:55 +0900] "GET /timer HTTP/2.0" 304 0 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0"`;

const pct = (n: number, total: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : "0%");

export function LogTool() {
  const [input, setInput] = useState("");
  const [file, setFile] = useState<{ name: string; size: number; text: string } | null>(null);
  const [result, setResult] = useState<{ text: string; summary: LogSummary } | null>(null);
  const [tab, setTab] = useState<TopKey>("ip");
  const worker = useRef<Worker | null>(null);

  const text = file ? file.text : input;
  const s = text.trim() && result?.text === text ? result.summary : null;

  // 적기를 멈추면 Worker 에서 분석
  useEffect(() => {
    if (!text.trim()) return;
    const timer = setTimeout(() => {
      const w = (worker.current ??= inlineWorker(logWorker));
      const id = Date.now();
      w.onmessage = (e: MessageEvent<LogResponse>) => {
        if (e.data.id === id) setResult({ text, summary: e.data.summary });
      };
      w.postMessage({ id, text } satisfies LogRequest);
    }, 200);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => () => {
    worker.current?.terminate();
    worker.current = null;
  }, []);

  async function open(picked: File | undefined) {
    if (!picked) return;
    if (picked.size > MAX_FILE) return toast("200MB 보다 큰 파일은 열지 못해요..", "warning");
    setFile({ name: picked.name, size: picked.size, text: await picked.text() });
  }

  const maxHour = s ? Math.max(1, ...s.hours) : 1;
  const tops = s?.tops[tab] ?? [];

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section
          title="로그"
          action={
            <div className="flex gap-tight">
              <Button size="sm" variant="ghost" onClick={() => { setFile(null); setInput(SAMPLE); }}>예시</Button>
              {text && <Button size="sm" variant="ghost" onClick={() => { setFile(null); setInput(""); }}>지우기</Button>}
              <FileButton accept=".log,.txt,text/plain" onFile={(f) => void open(f)} />
            </div>
          }
        >
          {file ? (
            <p className="flex items-center gap-inline rounded-md border px-group py-inline text-sm">
              <span className="min-w-0 flex-1 break-all">{file.name}</span>
              <span className="text-xs text-muted-foreground">{size(file.size)}</span>
            </p>
          ) : (
            <Textarea aria-label="로그" rows={12} spellCheck={false} wrap="off" className="font-mono text-xs" value={input} placeholder='203.0.113.7 - - [10/Oct/2026:09:12:01 +0900] "GET / HTTP/2.0" 200 5120 "-" "Mozilla/5.0"' onChange={(e) => setInput(e.target.value)} />
          )}
        </Section>

        <Section title="요약">
          {!s ? (
            text.trim() && <Spinner />
          ) : (
            <InfoList
              items={[
                ["요청", `${num(s.parsed)}건`],
                ["읽지 못한 줄", `${num(s.skipped)}줄`],
                ["고유 IP", `${num(s.ips)}개`],
                ["전송량", size(s.bytes)],
                ["기간", s.first ? `${s.first} ~ ${s.last}` : "-"],
                ...(["2xx 성공", "3xx 이동", "4xx 요청 오류", "5xx 서버 오류"] as const).map((label, i): [string, string] => [label, `${num(s.classes[i + 1])}건 (${pct(s.classes[i + 1], s.parsed)})`]),
              ]}
            />
          )}
        </Section>
      </Columns>

      {s && s.parsed > 0 && (
        <>
          <Section title="시간대별 요청">
            <figure className="flex flex-col gap-tight">
              <div className="flex h-32 items-end gap-tight border-b">
                {s.hours.map((n, h) => (
                  <div key={h} title={`${h}시 ${num(n)}건`} className="flex h-full flex-1 items-end hover:bg-muted">
                    <div className="w-full rounded-t-sm bg-primary" style={{ height: `${(n / maxHour) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                <span>0시</span><span>6시</span><span>12시</span><span>18시</span><span>23시</span>
              </div>
            </figure>
          </Section>

          <Section title="많이 나온 순">
            <Segmented label="기준" options={TOPS} value={tab} onChange={setTab} />
            {tops.length ? (
              <ol className="flex flex-col divide-y rounded-md border text-sm">
                {tops.map((t, i) => (
                  <li key={t.value} className="flex items-center gap-inline px-inline py-tight">
                    <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 font-mono text-xs break-all">{t.value}</span>
                    <span className="tabular-nums">{num(t.count)}</span>
                    <span className="w-14 text-right text-muted-foreground tabular-nums">{pct(t.count, s.parsed)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState />
            )}
          </Section>
        </>
      )}
    </div>
  );
}
