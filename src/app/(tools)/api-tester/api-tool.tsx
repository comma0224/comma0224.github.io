"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { copyText, CopyButton } from "@/components/kit/copy-button";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bytes } from "@/lib/format";
import { isObject, localValue } from "@/lib/local-value";
import { METHODS, type Method, type RequestSpec, type ResponseInfo, send, toCurl } from "./request";

const HISTORY_LIMIT = 10;
const isSpecList = (v: unknown): RequestSpec[] | undefined =>
  Array.isArray(v) && v.every((x) => isObject(x) && typeof x.url === "string" && typeof x.method === "string" && typeof x.headers === "string" && typeof x.body === "string") ? (v as RequestSpec[]) : undefined;
const history = localValue<RequestSpec[]>("api-tester:history", [], isSpecList);

/** 남기면 안 되는 헤더(인증·쿠키·키·토큰·비밀)는 'Authorization: ' 처럼 이름만 */
const SECRET_HEADER = /^\s*(authorization|proxy-authorization|cookie|[\w-]*(token|secret|api-?key|password)[\w-]*)\s*:/i;
const maskSecrets = (headers: string) => headers.split("\n").map((l) => (SECRET_HEADER.test(l) ? `${l.slice(0, l.indexOf(":") + 1)} ` : l)).join("\n");

const SAMPLE: RequestSpec = { method: "GET", url: "https://jsonplaceholder.typicode.com/todos/1", headers: "Accept: application/json", body: "" };
const METHOD_OPTIONS = METHODS.map((m) => ({ value: m, label: m }));

export function ApiTool() {
  const [spec, setSpec] = useState<RequestSpec>(SAMPLE);
  const [response, setResponse] = useState<ResponseInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const recent = history.use();
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const set = (patch: Partial<RequestSpec>) => setSpec({ ...spec, ...patch });
  const validUrl = /^https?:\/\/\S+$/i.test(spec.url);
  const hasBody = spec.method !== "GET" && spec.method !== "HEAD";

  async function run() {
    if (!validUrl) return setError("http:// 나 https:// 로 시작하는 주소가 필요해요..");
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30_000);
    setBusy(true);
    setError("");
    setResponse(null);
    // 브라우저에 남기는 기록엔 토큰·키 값을 빼고 이름만(다시 쓸 땐 값만 채우면 됨)
    const saved = { ...spec, headers: maskSecrets(spec.headers) };
    history.set([saved, ...recent.filter((h) => !(h.url === spec.url && h.method === spec.method))].slice(0, HISTORY_LIMIT));
    try {
      setResponse(await send(spec, controller.signal));
    } catch (e) {
      if (controller.signal.aborted) setError("30초 안에 응답이 없어서 멈췄어요..");
      else if (spec.url.startsWith("http://")) setError("https 화면에선 http:// 주소로 보내지 못해요..");
      else setError(`응답을 읽지 못했어요.. 상대 서버가 브라우저 요청(CORS)을 막았거나 주소가 틀렸어요 (${e instanceof Error ? e.message : ""})`);
    } finally {
      clearTimeout(timeout);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-group">
      <Section title="요청">
        <form className="flex items-center gap-inline" onSubmit={(e) => { e.preventDefault(); void run(); }}>
          <Pick aria-label="메서드" options={METHOD_OPTIONS} value={spec.method} onChange={(method: Method) => set({ method })} className="w-28 shrink-0" />
          <Input aria-label="주소" className="h-8 font-mono" spellCheck={false} placeholder="https://api.example.com/users" value={spec.url} onChange={(e) => set({ url: e.target.value.trim() })} />
          <Button type="submit" size="sm" className="shrink-0" disabled={busy || !spec.url}>보내기</Button>
        </form>
        <Columns>
          <Textarea aria-label="헤더" rows={5} spellCheck={false} className="font-mono" placeholder={"Authorization: Bearer TOKEN\nAccept: application/json"} value={spec.headers} onChange={(e) => set({ headers: e.target.value })} />
          <Textarea aria-label="본문" rows={5} spellCheck={false} className="font-mono" disabled={!hasBody} placeholder={hasBody ? '{ "name": "comma" }' : "본문 없음"} value={hasBody ? spec.body : ""} onChange={(e) => set({ body: e.target.value })} />
        </Columns>
        <div className="flex flex-wrap gap-inline">
          <Button size="sm" variant="outline" disabled={!spec.url} onClick={() => void copyText(toCurl(spec))}>curl 복사</Button>
          <Button size="sm" variant="ghost" onClick={() => setSpec(SAMPLE)}>예시</Button>
        </div>
      </Section>

      <Columns>
        <Section title="응답" action={<CopyButton text={response?.body ?? ""} />}>
          {error && <p className="text-sm text-danger">{error}</p>}
          {response && (
            <>
              <div className="flex flex-wrap items-center gap-inline text-xs text-muted-foreground tabular-nums">
                <Badge variant={response.status >= 400 ? "destructive" : response.status < 300 ? "default" : "outline"}>{response.status} {response.statusText}</Badge>
                <span>{Math.round(response.ms)}ms</span>
                <span>{bytes(response.size)}</span>
              </div>
              <pre className="max-h-[480px] overflow-auto rounded-md border p-group font-mono text-xs break-all whitespace-pre-wrap">{response.body || "-"}</pre>
              {response.headers.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-group gap-y-tight font-mono text-xs">
                  {response.headers.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="whitespace-nowrap text-muted-foreground">{k}</dt>
                      <dd className="break-all">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        </Section>

        <Section title="최근 요청" action={<Button size="sm" variant="ghost" disabled={!recent.length} onClick={() => history.set([])}>지우기</Button>}>
          {recent.length > 0 && (
            <ul className="flex flex-col divide-y rounded-md border text-sm">
              {recent.map((h) => (
                <li key={`${h.method} ${h.url}`}>
                  <button type="button" className="flex w-full cursor-pointer items-center gap-inline px-inline py-tight text-left hover:bg-muted" onClick={() => setSpec(h)}>
                    <Badge variant="outline">{h.method}</Badge>
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">{h.url}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Columns>
    </div>
  );
}
