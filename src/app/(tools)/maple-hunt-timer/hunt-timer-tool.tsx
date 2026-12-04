"use client";

import { useEffect, useState } from "react";
import { clock } from "@/components/clock";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Check } from "@/components/form";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNow } from "@/lib/local-value";
import { add, loadTimers, remove, setMinutes, setOptions, start, stop, useTimers } from "./timers";

export function HuntTimerTool() {
  const s = useTimers();
  const running = s.timers.some((t) => t.endsAt !== null);
  const now = useNow(running ? 250 : 60_000);
  const [name, setName] = useState("");
  const [minutes, setNewMinutes] = useState("10");

  useEffect(loadTimers, []);

  function addTimer() {
    const n = name.trim();
    const m = Math.floor(toAmount(minutes) ?? 0);
    if (!n) return toast("타이머 이름을 넣어 주세요", "warning");
    if (m < 1 || m > 600) return toast("1~600분 사이로 넣어 주세요", "warning");
    add(n, m);
    setName("");
  }

  async function toggleNotify(checked: boolean) {
    if (!checked) return setOptions({ notify: false });
    if (!("Notification" in window)) return toast("이 브라우저는 알림을 지원하지 않아요..", "warning");
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (permission === "granted") setOptions({ notify: true });
    else toast("브라우저에서 알림 권한이 막혀 있어요..", "warning");
  }

  return (
    <>
      <Section title="타이머">
        {s.timers.length ? (
          <div className="grid gap-inline @md:grid-cols-2 @5xl:grid-cols-3">
            {s.timers.map((t) => {
              const left = t.endsAt === null || now === null ? null : Math.max(0, t.endsAt - now);
              const total = t.minutes * 60_000;
              const progress = left === null ? 0 : 1 - left / total;
              return (
                <div key={t.id} className="relative flex flex-col gap-inline overflow-hidden rounded-md border p-group">
                  <div className="flex items-center gap-inline">
                    <h3 className="min-w-0 flex-1 truncate">{t.name}</h3>
                    {t.done && <Badge>시간이 됐어요</Badge>}
                    <RemoveButton label={`${t.name} 지우기`} onClick={() => remove(t.id)} />
                  </div>
                  <output className="font-mono text-2xl font-semibold tabular-nums">{clock(left === null ? total : Math.ceil(left / 1000) * 1000)}</output>
                  <div className="flex flex-wrap items-center gap-inline">
                    <Button size="sm" onClick={() => start(t.id)}>{t.endsAt === null ? "시작" : "다시 시작"}</Button>
                    <Button size="sm" variant="outline" disabled={t.endsAt === null && !t.done} onClick={() => stop(t.id)}>{t.endsAt === null ? "확인" : "멈춤"}</Button>
                    <AmountInput
                      aria-label={`${t.name} 분`}
                      unit="분"
                      className="ml-auto w-24"
                      value={String(t.minutes)}
                      disabled={t.endsAt !== null}
                      onValue={(v) => setMinutes(t.id, Math.min(600, Math.max(1, Math.floor(Number(v) || 1))))}
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-muted">
                    <div className="h-full bg-primary" style={{ width: `${progress * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState />
        )}
        <form
          className="flex flex-wrap items-center gap-inline"
          onSubmit={(e) => {
            e.preventDefault();
            addTimer();
          }}
        >
          <Input aria-label="새 타이머 이름" maxLength={20} placeholder="새 타이머 이름" value={name} onChange={(e) => setName(e.target.value)} className="h-8 w-40 min-w-0 flex-1 @md:flex-none" />
          <AmountInput aria-label="새 타이머 분" unit="분" value={minutes} onValue={setNewMinutes} className="w-24" />
          <Button size="sm" variant="outline" type="submit">추가</Button>
        </form>
      </Section>

      <Section title="알림">
        <div className="flex flex-wrap gap-group">
          <Check checked={s.sound} onChange={(v) => setOptions({ sound: v })}>알림음</Check>
          <Check checked={s.notify} onChange={(v) => void toggleNotify(v)}>브라우저 알림</Check>
        </div>
      </Section>
    </>
  );
}
