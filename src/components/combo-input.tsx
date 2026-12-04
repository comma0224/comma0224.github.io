"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";

// 후보가 뜨는 글자 칸 — 쓰는 대로 후보를 거르고, 후보 밖 글자도 그대로 된다. 브라우저 <datalist> 는 꾸밀 수 없어 이것으로(사용자 11-21)
// 후보는 맞는 것 50개까지(목록이 길어도 팝업이 무거워지지 않게). value·onChange 는 Input 처럼(이벤트 대신 글자를 받음), 나머지 속성은 Input 에 그대로
export function ComboInput({ options, value, onChange, ...props }: Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Autocomplete.Root items={options} limit={50} value={value} onValueChange={(v) => onChange(v)}>
      <Autocomplete.Input render={<Input {...props} />} />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4} className="isolate z-50 outline-none data-empty:hidden">
          <Autocomplete.Popup className="max-h-[min(18rem,var(--available-height))] w-(--anchor-width) max-w-(--available-width) overflow-y-auto rounded-lg border bg-popover p-tight text-popover-foreground outline-none">
            <Autocomplete.List>
              {(item: string) => (
                <Autocomplete.Item key={item} value={item} className="cursor-default truncate rounded-md px-inline py-1.5 text-sm outline-none select-none data-highlighted:bg-muted">
                  {item}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
