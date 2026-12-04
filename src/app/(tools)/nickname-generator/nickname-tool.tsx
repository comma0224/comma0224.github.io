"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { copyText } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { generate, STYLES, type StyleKey } from "./words";

const COUNT = 12;
const OPTIONS = STYLES.map((s) => ({ value: s.key, label: s.label }));

export function NicknameTool() {
  const [style, setStyle] = useState<StyleKey>("korean");
  const [names, setNames] = useState<string[]>([]);
  // 미리 굽는 화면엔 난수를 넣지 않는다 — 열린 뒤에 뽑기
  useEffect(() => {
    const id = setTimeout(() => setNames(generate("korean", COUNT)));
    return () => clearTimeout(id);
  }, []);
  return (
    <Section title="닉네임" action={<Button size="sm" onClick={() => setNames(generate(style, COUNT))}><RefreshCw />다시 뽑기</Button>}>
      <Segmented label="종류" value={style} options={OPTIONS} onChange={(s) => { setStyle(s); setNames(generate(s, COUNT)); }} />
      <ul className="grid gap-inline @md:grid-cols-2 @3xl:grid-cols-3">
        {names.map((name) => (
          <li key={name}>
            <button type="button" onClick={() => copyText(name)} className="w-full rounded-md border px-group py-inline text-left text-base hover:bg-muted">{name}</button>
          </li>
        ))}
      </ul>
    </Section>
  );
}
