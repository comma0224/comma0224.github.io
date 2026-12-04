import type { ReactNode } from "react";

/** 칸 — 흰 바탕 + 테두리 한 줄로 영역을 나눈다(회색으로 칠하지 않음). 제목 + 안쪽 내용, 안쪽 간격 group(16). action 은 제목 오른쪽(지우기 등) */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="@container flex min-w-0 flex-col gap-group rounded-md border p-group">
      {action ? (
        <div className="flex items-center gap-inline">
          <h2 className="min-w-0 flex-1 font-medium">{title}</h2>
          {action}
        </div>
      ) : (
        <h2 className="font-medium">{title}</h2>
      )}
      {children}
    </section>
  );
}
