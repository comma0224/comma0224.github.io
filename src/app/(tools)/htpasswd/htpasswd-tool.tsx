"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download } from "@/lib/download";
import { useAction } from "@/lib/async";
import { HASH_TYPES, type HashType, hashPassword, verifyLine } from "./htpasswd";

const TYPES = HASH_TYPES.map((t) => ({ value: t.key, label: t.label }));
const COSTS = [5, 8, 10, 12, 14].map((c) => ({ value: String(c), label: `강도 ${c}` }));

export function HtpasswdTool() {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [type, setType] = useState<HashType>("bcrypt");
  const [cost, setCost] = useState("10");
  const [lines, setLines] = useState<string[]>([]);
  const action = useAction();

  const [checkLine, setCheckLine] = useState("");
  const [checkPassword, setCheckPassword] = useState("");
  const [check, setCheck] = useState<{ key: string; ok: boolean | null } | null>(null);
  const checkKey = `${checkLine}\n${checkPassword}`;
  const checked = checkLine.trim() && checkPassword && check?.key === checkKey ? check : null;

  const output = lines.length ? `${lines.join("\n")}\n` : "";
  const name = user.trim();

  const add = () => {
    if (!name || !password) return;
    if (name.includes(":")) return void toast("아이디에 콜론(:)은 못 써요..", "warning");
    void action.run(async () => {
      const hash = await hashPassword(password, type, Number(cost));
      // 같은 아이디는 새 줄로 바꾼다
      setLines((prev) => [...prev.filter((l) => !l.startsWith(`${name}:`)), `${name}:${hash}`]);
      setUser("");
      setPassword("");
    });
  };

  useEffect(() => {
    if (!checkLine.trim() || !checkPassword) return;
    const key = `${checkLine}\n${checkPassword}`;
    verifyLine(checkLine.trim(), checkPassword).then((ok) => setCheck({ key, ok }), () => setCheck({ key, ok: false }));
  }, [checkLine, checkPassword]);

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="사용자 더하기">
          <div className="flex flex-wrap items-center gap-inline">
            <Segmented label="해시" options={TYPES} value={type} onChange={setType} />
            {type === "bcrypt" && <Pick aria-label="강도" options={COSTS} value={cost} onChange={setCost} className="w-24" />}
          </div>
          <form className="flex flex-wrap gap-inline" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <Input aria-label="아이디" placeholder="아이디" autoComplete="off" spellCheck={false} className="h-8 w-36" value={user} onChange={(e) => setUser(e.target.value)} />
            <Input aria-label="비밀번호" placeholder="비밀번호" type="password" autoComplete="new-password" className="h-8 w-44" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button type="submit" size="sm" disabled={action.busy || !name || !password}>더하기</Button>
          </form>
        </Section>

        <Section
          title="결과"
          action={
            <div className="flex gap-tight">
              <Button size="sm" variant="ghost" disabled={!output} onClick={() => download(output, ".htpasswd")}>저장</Button>
              <CopyButton text={output} />
            </div>
          }
        >
          {lines.length > 0 && (
            <ul className="flex flex-col divide-y rounded-md border">
              {lines.map((line) => (
                <li key={line} className="flex items-center gap-inline px-inline py-tight">
                  <span className="min-w-0 flex-1 font-mono text-xs break-all">{line}</span>
                  <RemoveButton label="지우기" onClick={() => setLines((prev) => prev.filter((l) => l !== line))} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Columns>

      <Section title="확인">
        <Input aria-label="htpasswd 줄" spellCheck={false} className="h-8 font-mono" placeholder="admin:$apr1$…" value={checkLine} onChange={(e) => setCheckLine(e.target.value)} />
        <div className="flex flex-wrap items-center gap-inline">
          <Input type="password" aria-label="확인할 비밀번호" placeholder="비밀번호" autoComplete="off" className="h-8 w-60" value={checkPassword} onChange={(e) => setCheckPassword(e.target.value)} />
          {checked && (checked.ok === null
            ? <Badge variant="outline">확인할 수 없는 형식</Badge>
            : <Badge variant={checked.ok ? "default" : "destructive"}>{checked.ok ? "맞아요" : "안 맞아요.."}</Badge>)}
        </div>
      </Section>
    </div>
  );
}
