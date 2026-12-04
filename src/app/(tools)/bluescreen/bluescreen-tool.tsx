"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


const CODES = [
  "CRITICAL_PROCESS_DIED",
  "SYSTEM_THREAD_EXCEPTION_NOT_HANDLED",
  "KERNEL_SECURITY_CHECK_FAILURE",
  "IRQL_NOT_LESS_OR_EQUAL",
  "MEMORY_MANAGEMENT",
  "PAGE_FAULT_IN_NONPAGED_AREA",
  "DPC_WATCHDOG_VIOLATION",
  "WHEA_UNCORRECTABLE_ERROR",
  "UNEXPECTED_KERNEL_MODE_TRAP",
];

// 글자 크기는 상자 폭 기준(cqw) — 미리보기와 전체 화면이 같은 비율
function Screen({ code, percent, className, ...props }: { code: string; percent: number } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("@container bg-bsod text-white select-none", className)} {...props}>
      <div className="flex h-full flex-col justify-center gap-[2.5cqw] px-[10cqw] text-[1.6cqw] leading-snug">
        <p className="text-[9cqw] leading-none">:(</p>
        <p className="max-w-[60cqw] text-[2.4cqw]">PC에 문제가 발생하여 다시 시작해야 합니다. 일부 오류 정보를 수집하고 있으며, 그런 다음 자동으로 다시 시작됩니다.</p>
        <p className="text-[2.4cqw]">{percent}% 완료</p>
        <div className="flex flex-col gap-[0.5cqw]">
          <p>이 문제와 가능한 수정 사항에 대한 자세한 내용은 나중에 온라인에서 이 오류를 검색하세요.</p>
          <p>지원 담당자에게 연락하는 경우 다음 정보를 제공하세요.</p>
          <p>중지 코드: {code}</p>
        </div>
      </div>
    </div>
  );
}


export function BluescreenTool() {
  const [code, setCode] = useState<string>(CODES[0]);
  const [running, setRunning] = useState(false);
  const [percent, setPercent] = useState(0);

  // 진행률 — 불규칙하게 오르다 100% 에서 멈춤
  useEffect(() => {
    if (!running) return;
    let id: ReturnType<typeof setTimeout>;
    const step = () => {
      setPercent((p) => Math.min(100, p + Math.floor(Math.random() * 12)));
      id = setTimeout(step, 600 + Math.random() * 1400);
    };
    id = setTimeout(step, 1000);
    return () => clearTimeout(id);
  }, [running]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (running && e.key === "Escape") stop();
  });
  const onFullscreen = useEffectEvent(() => {
    if (!document.fullscreenElement) setRunning(false);
  });

  // 다른 화면으로 가면 전체 화면을 풀고 끝냄
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    const fs = () => onFullscreen();
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setRunning(false);
    };
  }, []);

  function start() {
    setPercent(0);
    setRunning(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  function stop() {
    setRunning(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  return (
    <>
      <Section title="화면" action={<Button size="sm" onClick={start}>시작</Button>}>
        <div className="flex flex-wrap items-center gap-inline">
          <Pick aria-label="오류 코드" options={CODES.map((c) => ({ value: c, label: c }))} value={code} onChange={setCode} />
        </div>
        <Screen code={code} percent={0} className="aspect-video w-full max-w-2xl rounded-md" aria-hidden />
      </Section>
      {running && <Screen code={code} percent={percent} className="fixed inset-0 z-(--z-modal) cursor-none" role="dialog" aria-label="블루스크린 — Esc 로 끝내요" onDoubleClick={stop} />}
    </>
  );
}
