import { CircleHelp } from "lucide-react";
import { useId, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";

/**
 * ? 아이콘 + 설명 상자(옛 사이트 모양 — 사용자 11-18) — PC 는 마우스를 올리면, 휴대폰은 누르면(포커스) 보인다.
 * CSS 만 써서 글이 처음 HTML 에 그대로 있다(검색엔진도 읽음). 상자는 아이콘 아래 왼쪽 맞춤, 휴대폰은 화면 좌우 16px 안에 고정.
 * 아이콘과 상자 사이는 바깥 여백이 아니라 안쪽 여백(pt) — 마우스가 건너가도 닫히지 않게
 */
export function HelpTip({ label = "설명", children }: { label?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="group relative inline-flex">
      <button type="button" aria-label={label} aria-describedby={id} className={buttonVariants({ variant: "ghost", size: "icon-sm", className: "text-muted-foreground" })}>
        <CircleHelp />
      </button>
      <div
        role="tooltip"
        id={id}
        className="invisible absolute top-full left-0 z-20 w-88 pt-tight opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 max-md:fixed max-md:inset-x-group max-md:top-28 max-md:w-auto"
      >
        <div className="flex flex-col gap-tight rounded-md border bg-popover p-group text-sm leading-relaxed font-normal text-popover-foreground">{children}</div>
      </div>
    </div>
  );
}
