"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { parseUa, readEnv } from "./ua";

export function UaTool() {
  const [env, setEnv] = useState<[string, string][] | null>(null);
  const [ua, setUa] = useState("");
  const [input, setInput] = useState("");

  // navigator·screen 은 브라우저에서만 읽힌다
  useEffect(() => {
    void readEnv().then((rows) => {
      setEnv(rows);
      setUa(navigator.userAgent);
      setInput((x) => x || navigator.userAgent);
    });
  }, []);

  const p = input.trim() ? parseUa(input.trim()) : null;
  const summary = env ? [...env.map(([k, v]) => `${k}: ${v}`), `User-Agent: ${ua}`].join("\n") : "";

  return (
    <Columns>
      <Section title="내 환경" action={<CopyButton label="전체 복사" text={summary} />}>
        {env && <CopyRows rows={env} />}
      </Section>
      <Section title="User-Agent" action={input !== ua && <Button size="sm" variant="ghost" onClick={() => setInput(ua)}>내 것으로</Button>}>
        <Textarea aria-label="User-Agent" rows={4} spellCheck={false} className="font-mono text-xs" value={input} onChange={(e) => setInput(e.target.value)} />
        {p && (
          <CopyRows
            rows={[
              ["브라우저", p.browser],
              ["운영체제", p.os],
              ["기기", p.device],
              ["엔진", p.engine],
              ["봇·자동화", p.bot ? "봇으로 보여요" : "아니에요"],
            ]}
          />
        )}
      </Section>
    </Columns>
  );
}
