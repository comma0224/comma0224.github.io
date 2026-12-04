"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNow } from "@/lib/local-value";
import { type Algorithm, base32Decode, newSecret, parseUri, totp, type TotpOptions, toUri } from "./totp";

const DEFAULT: TotpOptions = { secret: "", digits: 6, period: 30, algorithm: "SHA-1", issuer: "COMMA", account: "" };
const ALGORITHMS = (["SHA-1", "SHA-256", "SHA-512"] as const).map((a) => ({ value: a, label: a }));
const DIGITS = [{ value: "6", label: "6자리" }, { value: "8", label: "8자리" }] as const;
const PERIODS = [{ value: "30", label: "30초" }, { value: "60", label: "60초" }] as const;

// QR 은 인증 앱이 잘 읽게 검은 무늬·흰 바탕으로 고정(qrcode 는 주소가 바뀔 때만 불러 그린다)
function useQr(uri: string) {
  const [qr, setQr] = useState({ uri: "", svg: "" });
  useEffect(() => {
    if (!uri) return;
    let live = true;
    void import("qrcode").then((QR) => QR.toString(uri, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } })).then((svg) => {
      if (live) setQr({ uri, svg: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` });
    });
    return () => { live = false; };
  }, [uri]);
  return qr.uri === uri ? qr.svg : "";
}

export function TotpTool() {
  const [opts, setOpts] = useState<TotpOptions>(DEFAULT);
  const [codes, setCodes] = useState<{ key: string; now: string; next: string } | null>(null);
  const now = useNow(500);
  const set = (patch: Partial<TotpOptions>) => setOpts((o) => ({ ...o, ...patch }));

  const key = base32Decode(opts.secret);
  const step = now === null ? null : Math.floor(now / 1000 / opts.period);
  const codeKey = key && step !== null ? JSON.stringify([opts.secret, step, opts.digits, opts.algorithm, opts.period]) : "";
  const shown = codes?.key === codeKey ? codes : null;
  const left = now === null ? 0 : opts.period - ((now / 1000) % opts.period);

  // 주기가 바뀔 때마다 지금·다음 코드(HMAC 은 비동기)
  useEffect(() => {
    const bytes = base32Decode(opts.secret);
    if (!codeKey || !bytes || step === null) return;
    let live = true;
    void Promise.all([totp(bytes, step, opts.digits, opts.algorithm), totp(bytes, step + 1, opts.digits, opts.algorithm)]).then(([a, b]) => {
      if (live) setCodes({ key: codeKey, now: a, next: b });
    });
    return () => { live = false; };
  }, [codeKey, opts.secret, step, opts.digits, opts.algorithm]);

  const uri = key ? toUri(opts) : "";
  const qr = useQr(uri);
  const half = opts.digits / 2;

  return (
    <Columns>
      <Section title="시크릿" action={<Button size="sm" variant="outline" onClick={() => set({ secret: newSecret() })}>새로 만들기</Button>}>
        <Input
          aria-label="시크릿(Base32) 또는 otpauth 주소"
          className="h-8 font-mono"
          spellCheck={false}
          autoComplete="off"
          value={opts.secret}
          placeholder="JBSWY3DPEHPK3PXP · otpauth://totp/…"
          onChange={(e) => set(parseUri(e.target.value) ?? { secret: e.target.value })}
        />
        {opts.secret && !key && <p className="text-sm text-danger">Base32(A~Z, 2~7)가 아니에요..</p>}
        <div className="flex flex-wrap gap-inline">
          <Input aria-label="발급자" placeholder="발급자" className="h-8 w-36" value={opts.issuer} onChange={(e) => set({ issuer: e.target.value })} />
          <Input aria-label="계정" placeholder="me@example.com" className="h-8 w-48" value={opts.account} onChange={(e) => set({ account: e.target.value })} />
        </div>
        <div className="flex flex-wrap items-center gap-inline">
          <Segmented label="자릿수" options={DIGITS} value={String(opts.digits) as "6" | "8"} onChange={(d) => set({ digits: Number(d) })} />
          <Segmented label="주기" options={PERIODS} value={String(opts.period) as "30" | "60"} onChange={(p) => set({ period: Number(p) })} />
          <Pick aria-label="알고리즘" options={ALGORITHMS} value={opts.algorithm} onChange={(algorithm: Algorithm) => set({ algorithm })} className="w-28" />
        </div>
      </Section>

      <Section title="코드" action={shown && <CopyButton text={shown.now} />}>
        {key && (
          <>
            <p className="font-mono text-4xl font-semibold tracking-wider tabular-nums">{shown ? `${shown.now.slice(0, half)} ${shown.now.slice(half)}` : "…"}</p>
            <ProgressBar value={left / opts.period} label="남은 시간" />
            <p className="text-sm text-muted-foreground tabular-nums">
              {Math.ceil(left)}초 · 다음 <span className="font-mono">{shown?.next ?? "…"}</span>
            </p>
            <div className="flex flex-wrap items-center gap-group">
              {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저에서 만든 SVG */}
              {qr && <img src={qr} width={160} height={160} alt="인증 앱으로 찍을 QR" className="rounded-md" />}
              <div className="flex min-w-0 flex-1 flex-col items-start gap-inline">
                <p className="font-mono text-xs break-all text-muted-foreground">{uri}</p>
                <CopyButton text={uri} label="주소 복사" />
              </div>
            </div>
          </>
        )}
      </Section>
    </Columns>
  );
}
