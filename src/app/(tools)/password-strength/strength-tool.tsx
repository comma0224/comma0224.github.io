"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { analyze, ATTACKS, duration, level, tips } from "./strength";

const TONE = { danger: "text-danger", warning: "text-warning", ok: "text-primary-text" };

export function StrengthTool() {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const r = pw ? analyze(pw) : null;
  const lv = r && level(r.bits);

  return (
    <Columns>
      <Section title="비밀번호">
        <div className="flex gap-tight">
          <Input
            type={show ? "text" : "password"}
            aria-label="확인할 비밀번호"
            autoComplete="off"
            spellCheck={false}
            className="h-8 font-mono"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <Button size="icon-sm" variant="ghost" aria-label={show ? "가리기" : "보기"} onClick={() => setShow(!show)}>
            {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
        </div>
        {r && (
          <div className="flex flex-wrap items-center gap-tight text-xs text-muted-foreground">
            <span>{r.length}자</span>
            {r.used.map((s) => <Badge key={s} variant="outline">{s}</Badge>)}
          </div>
        )}
      </Section>

      <Section title="결과">
        {r && lv && (
          <>
            <p className="flex items-baseline gap-inline">
              <span className={cn("text-xl font-semibold", TONE[lv.tone])}>{lv.label}</span>
              <span className="font-mono text-sm text-muted-foreground tabular-nums">약 {r.bits}비트</span>
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-group gap-y-inline text-sm">
              {ATTACKS.map(([name, speed]) => (
                <div key={name} className="contents">
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="tabular-nums">{duration(r.bits, speed)}</dd>
                </div>
              ))}
            </dl>
            {tips(r).length > 0 && (
              <ul className="flex list-disc flex-col gap-tight pl-group text-sm text-warning">
                {tips(r).map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
