"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Check, Field } from "@/components/form";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { capitalize, romanize, romanizeGiven, SURNAME_COMMON } from "./romanize";

const hangulOnly = (v: string) => v.replace(/[^가-힣]/g, "");
const join = (...xs: string[]) => xs.filter(Boolean).join(" ");

export function RomanizerTool() {
  const [surname, setSurname] = useState("");
  const [given, setGiven] = useState("");
  const [hyphen, setHyphen] = useState(false);
  const sur = hangulOnly(surname);
  const giv = hangulOnly(given);
  const s = capitalize(romanize(sur));
  const g = capitalize(romanizeGiven(giv, hyphen));
  const rows: [string, string][] = sur || giv ? [
    ["표기법 기준", join(s, g)],
    ["여권식(대문자)", join(s, g).toUpperCase()],
    ["이름 먼저", join(g, s)],
    ...(SURNAME_COMMON[sur] ?? []).filter((x) => x !== s).map((x): [string, string] => [`흔한 성 표기 ${x}`, join(x, g)]),
  ] : [];
  return (
    <Columns>
      <Section title="이름">
        <div className="flex flex-wrap gap-inline">
          <Field label="성" className="w-24" maxLength={2} placeholder="홍" value={surname} onChange={(e) => setSurname(e.target.value)} />
          <Field label="이름" className="w-40" maxLength={5} placeholder="길동" value={given} onChange={(e) => setGiven(e.target.value)} />
        </div>
        <Check checked={hyphen} onChange={setHyphen}>음절 사이 붙임표(Gil-dong)</Check>
      </Section>
      <Section title="결과">{rows.length ? <CopyRows rows={rows} /> : <EmptyState />}</Section>
    </Columns>
  );
}
