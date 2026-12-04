import type { ReactNode } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";

/** 제목 + 오른쪽 칩으로 내용을 바꾸는 구획(옵션 표·구간별 기대값처럼 같은 자리에 표 여럿) */
export function SectionTabs<K extends string>({ title, tabs, value, onChange, children }: { title: string; tabs: readonly { key: K; label: string }[]; value: K; onChange: (key: K) => void; children: ReactNode }) {
  return (
    <Section
      title={title}
      action={
        <div className="flex flex-wrap gap-tight" role="group" aria-label={title}>
          {tabs.map((t) => (
            <Button key={t.key} size="sm" variant="outline" aria-pressed={value === t.key} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => onChange(t.key)}>
              {t.label}
            </Button>
          ))}
        </div>
      }
    >
      {children}
    </Section>
  );
}
