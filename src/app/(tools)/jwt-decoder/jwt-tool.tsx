"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { CLAIM_LABELS, claimText, decodeJwt, HMAC_ALGS, isHmac, signHmac, verifyHmac, type DecodedJwt } from "./jwt";

// 예시 — 비밀 키 secret-key-for-sample
const SAMPLE = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0IiwibmFtZSI6IuyCrOyaqeyekCIsImlhdCI6MTc2MDAwMDAwMCwiZXhwIjo0MTAyNDQ0ODAwfQ.IPzyznddcRlpJPSH6j3aW9CMuPQumZ4NMitAe8QBy70";
const SAMPLE_PAYLOAD = '{\n  "sub": "1234",\n  "name": "사용자"\n}';
const MODES = [
  { value: "decode", label: "해석" },
  { value: "sign", label: "만들기" },
] as const;

function tryDecode(input: string): { jwt?: DecodedJwt; error?: string } {
  if (!input.trim()) return {};
  try {
    return { jwt: decodeJwt(input) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function SecretInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-tight text-sm">
      <span className="font-medium">비밀 키</span>
      <Input className="h-9 font-mono" spellCheck={false} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  return (
    <div className="flex flex-col gap-inline">
      <div className="flex items-center gap-inline">
        <h3 className="flex-1 text-sm font-medium">{title}</h3>
        <CopyButton text={text} />
      </div>
      <pre className="overflow-x-auto rounded-md border p-inline font-mono text-sm">{text}</pre>
    </div>
  );
}

function Decode({ input, setInput, secret, setSecret }: { input: string; setInput: (v: string) => void; secret: string; setSecret: (v: string) => void }) {
  const [at] = useState(() => Date.now()); // 화면을 연 시각 — 만료 판정 기준(그리는 동안 바뀌지 않게)
  const [check, setCheck] = useState<{ key: string; ok: boolean } | null>(null);
  const { jwt, error } = tryDecode(input);
  const exp = jwt?.payload.exp;
  const expired = typeof exp === "number" ? exp * 1000 <= at : null;
  const hmac = !!jwt && isHmac(jwt.header.alg);
  const key = `${input}\n${secret}`;
  const verified = hmac && secret && check?.key === key ? check.ok : null;

  // 서명 확인은 비동기 — 결과를 입력값과 함께 두고 지금 입력과 같을 때만 보인다
  useEffect(() => {
    const d = tryDecode(input).jwt;
    if (!d || !isHmac(d.header.alg) || !secret) return;
    const k = `${input}\n${secret}`;
    verifyHmac(d, secret).then((ok) => setCheck({ key: k, ok }), () => setCheck({ key: k, ok: false }));
  }, [input, secret]);

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="토큰" action={<Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>예시</Button>}>
          <Textarea aria-label="JWT" rows={8} spellCheck={false} className="font-mono break-all" value={input} onChange={(e) => setInput(e.target.value)} />
          {error && <p className="text-sm text-danger">{error}</p>}
          {jwt && (
            <div className="flex flex-wrap gap-tight">
              <Badge variant="outline">{String(jwt.header.alg ?? "알고리즘 없음")}</Badge>
              <Badge variant="outline" className={expired ? "text-danger" : undefined}>{expired === null ? "만료 없음" : expired ? "만료됨" : "만료 전"}</Badge>
              {verified !== null && <Badge variant={verified ? "default" : "outline"} className={verified ? undefined : "text-danger"}>{verified ? "서명 맞음" : "서명 틀림"}</Badge>}
            </div>
          )}
          {hmac && <SecretInput value={secret} onChange={setSecret} />}
        </Section>
        <Section title="내용">
          {jwt && (
            <>
              <JsonBlock title="Payload" value={jwt.payload} />
              <JsonBlock title="Header" value={jwt.header} />
            </>
          )}
        </Section>
      </Columns>
      {jwt && Object.keys(jwt.payload).length > 0 && (
        <Section title="클레임">
          <Table>
            <TableBody>
              {Object.entries(jwt.payload).map(([k, v]) => (
                <TableRow key={k}>
                  <TableCell className="w-px font-mono">{k}</TableCell>
                  <TableCell className="w-px text-muted-foreground">{CLAIM_LABELS[k] ?? ""}</TableCell>
                  <TableCell className="font-mono break-all whitespace-normal">{claimText(k, v)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      )}
    </div>
  );
}

function Sign({ onDecode }: { onDecode: (token: string, secret: string) => void }) {
  const [alg, setAlg] = useState<(typeof HMAC_ALGS)[number]>("HS256");
  const [text, setText] = useState(SAMPLE_PAYLOAD);
  const [secret, setSecret] = useState("");
  const [signed, setSigned] = useState<{ key: string; token: string } | null>(null);
  let payload: Record<string, unknown> | undefined;
  let error: string | undefined;
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v === "object" && v !== null && !Array.isArray(v)) payload = v as Record<string, unknown>;
    else error = "Payload 는 { } 로 감싼 JSON 객체여야 해요..";
  } catch {
    error = "Payload 가 JSON 이 아니에요..";
  }
  const key = `${alg}\n${text}\n${secret}`;
  const token = secret && payload && signed?.key === key ? signed.token : "";

  useEffect(() => {
    if (!payload || !secret) return;
    const k = `${alg}\n${text}\n${secret}`;
    void signHmac(alg, payload, secret).then((t) => setSigned({ key: k, token: t }));
  }, [alg, text, secret]); // eslint-disable-line react-hooks/exhaustive-deps -- payload 는 text 에서 나온다

  const stamp = (sec: number) => {
    if (!payload) return;
    const now = Math.floor(Date.now() / 1000);
    setText(JSON.stringify({ ...payload, iat: now, exp: now + sec }, null, 2));
  };

  return (
    <Columns>
      <Section title="Payload" action={<Segmented label="알고리즘" options={HMAC_ALGS.map((a) => ({ value: a, label: a }))} value={alg} onChange={setAlg} />}>
        <Textarea aria-label="Payload" rows={8} spellCheck={false} className="font-mono" value={text} onChange={(e) => setText(e.target.value)} />
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap items-center gap-tight">
          <span className="text-sm text-muted-foreground">만료</span>
          {[["1시간", 3600], ["1일", 86400], ["30일", 86400 * 30]].map(([l, s]) => (
            <Button key={l} size="sm" variant="outline" disabled={!payload} onClick={() => stamp(Number(s))}>{l}</Button>
          ))}
        </div>
        <SecretInput value={secret} onChange={setSecret} />
      </Section>
      <Section
        title="토큰"
        action={
          <div className="flex gap-tight">
            <Button size="sm" variant="ghost" disabled={!token} onClick={() => onDecode(token, secret)}>해석</Button>
            <CopyButton text={token} />
          </div>
        }
      >
        <Textarea aria-label="만든 토큰" rows={8} readOnly spellCheck={false} className="font-mono break-all" value={token} />
      </Section>
    </Columns>
  );
}

export function JwtTool() {
  const [mode, setMode] = useState<"decode" | "sign">("decode");
  const [input, setInput] = useState("");
  const [secret, setSecret] = useState("");
  return (
    <div className="flex flex-col gap-group">
      <Segmented label="할 일" options={MODES} value={mode} onChange={setMode} />
      {mode === "decode" ? (
        <Decode input={input} setInput={setInput} secret={secret} setSecret={setSecret} />
      ) : (
        <Sign onDecode={(t, s) => { setInput(t); setSecret(s); setMode("decode"); }} />
      )}
    </div>
  );
}
