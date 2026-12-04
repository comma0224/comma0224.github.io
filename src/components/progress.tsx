import { cn } from "@/lib/utils";

// 진행 표시 둘 — 비율로 나아가는 작업(올리기·내려받기)은 ProgressBar, 단계로 나뉘면 StepBar. 트랙은 구분선 색, 채움은 메인 채움

const toneFill = { warning: "bg-warning", danger: "bg-danger" };

/** 진행 막대 — value 0~1, label 은 화면 낭독기 이름(파일 이름 등). 쓰는 양처럼 '상태'를 보이는 막대는 tone 으로 경고·위험 색 */
export function ProgressBar({ value, label, tone, className }: { value: number; label: string; tone?: keyof typeof toneFill; className?: string }) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className={cn("h-1 overflow-hidden rounded-[1px] bg-border", className)}>
      <div className={cn("h-full transition-[width]", tone ? toneFill[tone] : "bg-primary")} style={{ width: `${percent}%` }} />
    </div>
  );
}

/** 단계 막대 — 지난·지금 단계는 메인 채움, 남은 단계는 구분선 색. step 은 1부터, label 은 지금 단계 이름 */
export function StepBar({ step, total, label, className }: { step: number; total: number; label: string; className?: string }) {
  return (
    <div role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-valuetext={`${step}단계 ${label}`} className={cn("flex gap-tight", className)}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("h-1 flex-1 rounded-[1px] transition-colors", i < step ? "bg-primary" : "bg-border")} />
      ))}
    </div>
  );
}
