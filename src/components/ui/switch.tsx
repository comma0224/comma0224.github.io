"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

// 옛 사이트 스위치(사용자 11-18) — 네모 판 40×22·모서리 4px, 꺼지면 회색(입력칸 테두리 색 — 3:1 로 보임)·켜지면 메인 채움,
// 안쪽 흰 네모 16px 가 3px 안에서 18px 미끄러진다(0.25초)
function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-[22px] w-10 shrink-0 items-center rounded-md p-[3px] transition-colors duration-250 outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-checked:bg-primary data-unchecked:bg-input data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-md bg-background transition-transform duration-250 data-checked:translate-x-[18px]"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
