"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";

/** 글자 복사 — 실패는 알림. 버튼이 아닌 곳(표의 숫자 등)에서 누를 땐 done 없이 불러 성공도 알림으로 */
export async function copyText(text: string, done?: () => void) {
  try {
    await navigator.clipboard.writeText(text);
    if (done) done();
    else toast("복사했어요");
  } catch {
    toast("복사하지 못했어요..", "danger");
  }
}

/** 글자 복사 — 누르면 잠깐 체크 표시. 비었으면 못 누른다 */
export function CopyButton({ text, label = "복사" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const copy = () => copyText(text, () => {
    setDone(true);
    setTimeout(() => setDone(false), 1200);
  });
  return (
    <Button size="sm" variant="outline" disabled={!text} onClick={() => void copy()}>
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
      {label}
    </Button>
  );
}
