"use client";

import { useDeferredValue, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { MermaidActions, MermaidView, useMermaid } from "@/components/kit/mermaid-view";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { parseSql, toMermaid } from "./erd";

const SAMPLE = `CREATE TABLE member (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '회원 번호',
  email VARCHAR(255) NOT NULL UNIQUE,
  nickname VARCHAR(30) NOT NULL
);

CREATE TABLE post (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  member_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (member_id) REFERENCES member (id)
);

CREATE TABLE comment (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  post_id BIGINT NOT NULL REFERENCES post (id),
  member_id BIGINT NOT NULL REFERENCES member (id),
  body TEXT
);`;

export function ErdTool() {
  const [sql, setSql] = useState(SAMPLE);
  const [withComments, setWithComments] = useState(true);
  const deferred = useDeferredValue(sql);
  const parsed = parseSql(deferred);
  const code = parsed.tables.length ? toMermaid(parsed, withComments) : "";
  const result = useMermaid(code);

  return (
    <div className="flex flex-col gap-section">
      <Columns>
        <Section title="SQL" action={<Button size="sm" variant="ghost" onClick={() => setSql(SAMPLE)}>예시 넣기</Button>}>
          <Textarea aria-label="SQL" rows={18} spellCheck={false} className="font-mono" value={sql} placeholder="CREATE TABLE …" onChange={(e) => setSql(e.target.value)} />
          <div className="flex flex-wrap items-center gap-inline">
            <Check checked={withComments} onChange={setWithComments}>설명(COMMENT) 넣기</Check>
            {parsed.tables.length > 0 && <span className="text-xs text-muted-foreground">테이블 {parsed.tables.length}개 · 관계 {parsed.relations.length}개</span>}
          </div>
          {deferred.trim() && !parsed.tables.length && <Notice>CREATE TABLE 문을 찾지 못했어요..</Notice>}
        </Section>
        <Section title="ERD" action={<MermaidActions svg={result?.svg ?? ""} name="erd" />}>
          <MermaidView result={result} />
        </Section>
      </Columns>
      {code && (
        <Section title="Mermaid 코드" action={<CopyButton text={code} />}>
          <Textarea aria-label="Mermaid 코드" rows={8} readOnly spellCheck={false} className="font-mono" value={code} />
        </Section>
      )}
    </div>
  );
}
