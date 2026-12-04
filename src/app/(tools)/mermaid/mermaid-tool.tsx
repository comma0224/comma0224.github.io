"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { MermaidActions, MermaidView, useMermaid } from "@/components/kit/mermaid-view";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";

const SAMPLES = {
  흐름도: `flowchart TD
  A[시작] --> B{로그인 했나요?}
  B -- 예 --> C[도구 쓰기]
  B -- 아니요 --> D[로그인]
  D --> C`,
  순서도: `sequenceDiagram
  participant 사용자
  participant 서버
  사용자->>서버: 로그인 요청
  서버-->>사용자: 토큰
  사용자->>서버: 토큰과 함께 요청
  서버-->>사용자: 결과`,
  간트: `gantt
  title 프로젝트 일정
  dateFormat YYYY-MM-DD
  section 기획
  요구 정리 :a1, 2026-11-01, 5d
  설계 :after a1, 7d
  section 개발
  화면 :2026-11-10, 10d
  서버 :2026-11-12, 12d`,
  클래스: `classDiagram
  class 회원 {
    +String 닉네임
    +int 레벨
    +글쓰기()
  }
  class 글 {
    +String 제목
    +String 본문
  }
  회원 "1" --> "*" 글 : 쓴다`,
  ER: `erDiagram
  MEMBER ||--o{ POST : writes
  POST ||--o{ COMMENT : has
  MEMBER {
    bigint id PK
    varchar nickname
  }
  POST {
    bigint id PK
    bigint member_id FK
    varchar title
  }`,
  파이: `pie title 방문 경로
  "검색" : 55
  "직접 방문" : 30
  "커뮤니티" : 15`,
  마인드맵: `mindmap
  root((COMMA))
    도구
      계산기
      변환기
    커뮤니티
      글
      위키`,
} as const;
type Sample = keyof typeof SAMPLES;

export function MermaidTool() {
  const [code, setCode] = useState<string>(SAMPLES.흐름도);
  const result = useMermaid(code);
  return (
    <Columns>
      <Section title="코드" action={
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button size="sm" variant="outline">예시 넣기</Button>} />
          <DropdownMenuContent align="end">
            {(Object.keys(SAMPLES) as Sample[]).map((s) => <DropdownMenuItem key={s} onClick={() => setCode(SAMPLES[s])}>{s}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
      }>
        <Textarea aria-label="Mermaid 코드" rows={18} spellCheck={false} className="font-mono" value={code} onChange={(e) => setCode(e.target.value)} />
      </Section>
      <Section title="그림" action={<MermaidActions svg={result?.svg ?? ""} name="diagram" />}>
        <MermaidView result={result} />
      </Section>
    </Columns>
  );
}
