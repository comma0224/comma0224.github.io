"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";
import { binary, bitsOf, explodeV6, formatIp, kindOf, maskOf, parseCidr, parseIp, subnet } from "./ip";

const PREFIX4 = Array.from({ length: 33 }, (_, p) => ({ value: String(p), label: `/${p}  ${formatIp({ version: 4, value: maskOf(p, 4) })}` }));
const PREFIX6 = Array.from({ length: 129 }, (_, p) => ({ value: String(p), label: `/${p}` }));
// 2^53 을 넘는 수는 Number 로 바꾸면 틀려서 글자 그대로 쉼표를 찍는다. IPv6 처럼 너무 길면 2의 거듭제곱으로
const count = (n: bigint, exp: number) => (exp > 48 ? `2^${exp}` : num(Number(n)));

export function CidrTool() {
  const [input, setInput] = useState("192.168.0.10/24");
  const [check, setCheck] = useState("");

  const parsed = parseCidr(input);
  const s = parsed && subnet(parsed.ip, parsed.prefix);
  const version = parsed?.ip.version ?? 4;
  const ip = (value: bigint) => formatIp({ version, value });
  const checkIp = check.trim() ? parseIp(check) : null;
  const hostBits = bitsOf(version) - (parsed?.prefix ?? 0);

  const rows: [string, string][] = !parsed || !s
    ? []
    : version === 4
      ? [
          ["CIDR", `${ip(s.network)}/${parsed.prefix}`],
          ["네트워크", ip(s.network)],
          ["브로드캐스트", ip(s.last)],
          ["쓸 수 있는 범위", `${ip(s.first)} ~ ${ip(s.usableLast)}`],
          ["쓸 수 있는 수", `${count(s.hosts, hostBits)} / ${count(s.size, hostBits)}`],
          ["서브넷 마스크", ip(s.mask)],
          ["와일드카드", ip(~s.mask & 0xffffffffn)],
        ]
      : [
          ["CIDR", `${ip(s.network)}/${parsed.prefix}`],
          ["네트워크", ip(s.network)],
          ["마지막 주소", ip(s.last)],
          ["펼친 표기", explodeV6(parsed.ip.value)],
          ["주소 수", count(s.size, hostBits)],
        ];

  return (
    <Columns>
      <Section title="입력">
        <div className="flex flex-wrap items-center gap-inline">
          <Input aria-label="IP / 접두사" className="h-8 min-w-0 flex-1 font-mono" spellCheck={false} placeholder="10.0.0.0/16 · 2001:db8::/48" value={input} onChange={(e) => setInput(e.target.value)} />
          <Pick
            aria-label="접두사"
            className="w-auto font-mono"
            disabled={!parsed}
            options={version === 4 ? PREFIX4 : PREFIX6}
            value={String(parsed?.prefix ?? 24)}
            onChange={(p) => parsed && setInput(`${formatIp(parsed.ip)}/${p}`)}
          />
        </div>
        {input.trim() && !parsed && <p className="text-sm text-danger">IP 형식이 맞지 않아요..</p>}
        <div className="flex flex-wrap items-center gap-inline">
          <Input aria-label="포함 확인할 IP" className="h-8 min-w-0 flex-1 font-mono" spellCheck={false} placeholder={version === 4 ? "포함 확인 192.168.0.77" : "포함 확인 2001:db8::77"} value={check} onChange={(e) => setCheck(e.target.value)} />
          {s && checkIp && (checkIp.version === version && checkIp.value >= s.network && checkIp.value <= s.last
            ? <Badge>범위 안</Badge>
            : <Badge variant="outline">범위 밖</Badge>)}
          {check.trim() && !checkIp && <Badge variant="destructive">형식 오류</Badge>}
        </div>
      </Section>

      <Section title="결과" action={parsed && <Badge variant="outline">{kindOf(parsed.ip)}</Badge>}>
        {parsed && s && (
          <>
            <CopyRows rows={rows} />
            {version === 4 && (
              <div className="grid grid-cols-[auto_1fr] gap-x-group gap-y-tight overflow-x-auto font-mono text-xs">
                {([["IP", parsed.ip.value], ["마스크", s.mask], ["네트워크", s.network]] as const).map(([label, n]) => (
                  <div key={label} className="contents">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="whitespace-nowrap">
                      {binary(n).split(".").map((octet, o) => (
                        <span key={o}>
                          {o > 0 && <span className="text-muted-foreground">.</span>}
                          {[...octet].map((ch, i) => (
                            <span key={i} className={o * 8 + i < parsed.prefix ? "font-semibold" : "text-muted-foreground"}>{ch}</span>
                          ))}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
