"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";
import { divisors, factorize, factorText, gcdLcm, readNumbers } from "./math";

const MAX_DIVISORS = 200;
// bigint 를 쉼표로 — Intl 이 bigint 도 받는다
const big = (n: bigint) => new Intl.NumberFormat("ko-KR").format(n);

export function GcdTool() {
  const [input, setInput] = useState("12 18 30");
  const { numbers, error } = readNumbers(input);
  const factors = numbers.map(factorize);
  const { gcd, lcm } = gcdLcm(numbers);
  const divs = numbers.length === 1 ? divisors(factors[0]) : null;

  return (
    <Columns>
      <Section title="수">
        <Input aria-label="정수 목록" inputMode="numeric" className="h-8 font-mono" placeholder="12 18 30" value={input} onChange={(e) => setInput(e.target.value)} />
        {error && <p className="text-sm text-danger">{error}</p>}
        {numbers.length > 0 && (
          <ul className="flex flex-col divide-y rounded-md border text-sm">
            {numbers.map((n, i) => (
              <li key={i} className="flex items-center justify-between gap-inline px-group py-tight font-mono tabular-nums">
                <span>{num(n)}</span>
                <span className="flex items-center gap-inline break-all">
                  {factorText(factors[i])}
                  {factors[i].length === 1 && factors[i][0][1] === 1 && <Badge variant="outline">소수</Badge>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="결과" action={numbers.length >= 2 && gcd === 1n && <Badge variant="outline">서로소</Badge>}>
        {numbers.length >= 2 ? (
          <CopyRows rows={[["최대공약수", big(gcd)], ["최소공배수", big(lcm)]]} />
        ) : divs && (
          <>
            <p className="text-sm font-medium">약수 {num(divs.length)}개</p>
            <p className="font-mono text-sm break-all">{divs.slice(0, MAX_DIVISORS).map(num).join(", ")}{divs.length > MAX_DIVISORS && " …"}</p>
          </>
        )}
      </Section>
    </Columns>
  );
}
