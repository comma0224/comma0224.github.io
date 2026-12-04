"use client";

import { Popover } from "@base-ui/react/popover";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 게임 칸 설명 — PC 는 마우스를 올리면, 휴대폰은 누르면 옆에 뜨는 상자(장비·보스·몬스터·HEXA 칸). 화면 밖이면 반대쪽으로(Base UI Popover).
 * 칸 자체가 버튼이라 label 은 화면 낭독기 이름. lines 를 주면 첫 줄 굵게 + 나머지 줄(흔한 모양), 아니면 tip 을 그대로
 */
export function GameTip({ label, tip, lines, className, children }: { label: string; tip?: ReactNode; lines?: string[]; className?: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={0} aria-label={label} className={cn("cursor-default outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
        {children}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="right" sideOffset={8} collisionPadding={8} className="z-50">
          <Popover.Popup className="flex w-80 max-w-[calc(100vw-16px)] flex-col gap-inline rounded-md border bg-popover p-group text-sm text-popover-foreground outline-none">
            {lines ? (
              <div className="flex flex-col gap-tight text-xs">
                {lines.map((l, i) => (
                  <span key={i} className={i ? "text-muted-foreground" : "font-medium text-foreground"}>
                    {l}
                  </span>
                ))}
              </div>
            ) : (
              tip
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
