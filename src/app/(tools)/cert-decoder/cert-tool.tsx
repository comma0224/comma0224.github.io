"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { FileButton } from "@/components/kit/file-button";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dateTime, num } from "@/lib/format";
import { useNow } from "@/lib/local-value";
import { type Certificate, decode } from "./x509";

const DAY = 86_400_000;
const MAX_BYTES = 1024 * 1024;
const when = (t: number) => (Number.isNaN(t) ? "-" : dateTime(t));
const dn = (pairs: [string, string][]) => pairs.map(([k, v]) => `${k}=${v}`).join(", ");

function Status({ cert, now }: { cert: Certificate; now: number | null }) {
  if (now === null) return null;
  if (now < cert.notBefore) return <Badge variant="outline">시작 전</Badge>;
  const left = Math.floor((cert.notAfter - now) / DAY);
  if (now > cert.notAfter) return <Badge variant="destructive">만료 · {num(-left)}일 지남</Badge>;
  return <Badge variant={left < 30 ? "destructive" : "default"}>유효 · {num(left)}일 남음</Badge>;
}

export function CertTool() {
  const now = useNow(60_000);
  const [input, setInput] = useState("");
  const [file, setFile] = useState<{ name: string; data: Uint8Array } | null>(null);
  const [result, setResult] = useState<{ key: string; certs: Certificate[] } | { key: string; error: string } | null>(null);

  const key = file ? `file:${file.name}:${file.data.length}` : input.trim();
  const current = key && result?.key === key ? result : null;

  useEffect(() => {
    if (!key) return;
    let stale = false;
    decode(file ? file.data : input).then(
      (certs) => { if (!stale) setResult({ key, certs }); },
      (e: Error) => { if (!stale) setResult({ key, error: e.message }); },
    );
    return () => { stale = true; };
  }, [key, file, input]);

  return (
    <Columns>
      <Section
        title="인증서"
        action={
          <div className="flex gap-tight">
            {(input || file) && <Button size="sm" variant="ghost" onClick={() => { setInput(""); setFile(null); }}>지우기</Button>}
            <FileButton
              accept=".pem,.crt,.cer,.der"
              onFile={async (picked) => {
                if (!picked) return;
                if (picked.size > MAX_BYTES) return toast("1MB 보다 큰 파일은 읽지 못해요..", "warning");
                setFile({ name: picked.name, data: new Uint8Array(await picked.arrayBuffer()) });
                setInput("");
              }}
            />
          </div>
        }
      >
        <Textarea
          aria-label="인증서"
          rows={14}
          spellCheck={false}
          className="font-mono text-xs"
          value={input}
          placeholder={file ? file.name : "-----BEGIN CERTIFICATE-----\nMIID…\n-----END CERTIFICATE-----"}
          onChange={(e) => { setInput(e.target.value); setFile(null); }}
        />
      </Section>

      <Section title="결과">
        {current && ("error" in current ? (
          <p className="text-sm text-danger">{current.error}</p>
        ) : (
          current.certs.map((cert, i) => (
            <div key={i} className="flex flex-col gap-inline border-t pt-group first:border-0 first:pt-0">
              <div className="flex flex-wrap items-center gap-inline">
                <h3 className="min-w-0 font-medium break-all">
                  {current.certs.length > 1 && <span className="mr-tight text-muted-foreground">{i + 1}.</span>}
                  {cert.subject.find(([k]) => k === "CN")?.[1] || dn(cert.subject) || "-"}
                </h3>
                <Status cert={cert} now={now} />
                {cert.isCa && <Badge variant="outline">CA</Badge>}
              </div>
              <InfoList
                items={[
                  ["주체", dn(cert.subject) || "-"],
                  ["발급자", dn(cert.issuer) || "-"],
                  ["시작", when(cert.notBefore)],
                  ["만료", when(cert.notAfter)],
                  ["SAN", cert.san.length ? <span className="font-mono text-xs">{cert.san.join(", ")}</span> : "-"],
                  ["공개 키", cert.publicKey],
                  ["서명", cert.signature],
                  ["용도", [...cert.keyUsage, ...cert.extKeyUsage].join(", ") || "-"],
                  ["버전", `v${cert.version}`],
                ]}
              />
              <CopyRows rows={[["일련번호", cert.serial], ["SHA-256", cert.sha256], ["SHA-1", cert.sha1]]} />
            </div>
          ))
        ))}
      </Section>
    </Columns>
  );
}
