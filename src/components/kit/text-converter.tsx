"use client";

import type { ReactNode } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Columns } from "./columns";
import { CopyButton } from "./copy-button";

export interface ConvertResult {
  output: string;
  error?: string;
}

/** 글자 변환 — convert 가 던지면 그 문장을 오류로(입력이 비면 빈 결과) */
export function runConvert(input: string, convert: (input: string) => string): ConvertResult {
  if (!input) return { output: "" };
  try {
    return { output: convert(input) };
  } catch (e) {
    return { output: "", error: e instanceof Error ? e.message : "바꾸지 못했어요.." };
  }
}

/** 입력 | 결과 두 칸, 적는 동안 바로 바꾼다. 오류는 결과 칸 아래 한 줄(적는 동안 계속 바뀌는 상태라 알림으로 띄우지 않는다) */
export function TextConverter({ head, input, onInput, result, placeholder, options, onSwap }: {
  /** 입력 칸 제목 오른쪽(방식 고르기) */
  head?: ReactNode;
  input: string;
  onInput: (v: string) => void;
  result: ConvertResult;
  placeholder?: string;
  options?: ReactNode;
  /** 결과를 입력으로 옮기고 방향을 바꿈 — 양방향 변환만 */
  onSwap?: () => void;
}) {
  return (
    <Columns>
      <Section title="입력" action={head}>
        <Textarea aria-label="입력" rows={10} spellCheck={false} className="font-mono" value={input} placeholder={placeholder} onChange={(e) => onInput(e.target.value)} />
        {options && <div className="flex flex-wrap items-center gap-x-group gap-y-inline">{options}</div>}
      </Section>
      <Section
        title="결과"
        action={
          <div className="flex gap-tight">
            {onSwap && (
              <Button size="sm" variant="ghost" onClick={onSwap} disabled={!result.output}>
                입력으로
              </Button>
            )}
            <CopyButton text={result.output} />
          </div>
        }
      >
        <Textarea aria-label="결과" rows={10} readOnly spellCheck={false} className="font-mono" value={result.output} />
        {result.error && <p className="text-sm text-danger">{result.error}</p>}
      </Section>
    </Columns>
  );
}
