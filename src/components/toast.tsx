"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getLang, t, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// 알림(옛 사이트 모양 — 사용자 11-18): 헤더 아래 오른쪽에 잠깐(4초) 떴다 사라진다. 어디서든 toast("저장했어요"), 실패는 toast("…", "danger").
// 종류는 기본·위험·경고·알림(상태 색 — globals.css). 같은 문구가 떠 있으면 새로 쌓지 않고 시간만 다시 센다(연타)
export type ToastVariant = "default" | "danger" | "warning" | "info";

const variantClass: Record<ToastVariant, string> = {
  default: "border-foreground bg-foreground text-background",
  danger: "border-danger-border bg-danger-soft text-danger",
  warning: "border-warning-border bg-warning-soft text-warning",
  info: "border-info-border bg-info-soft text-info",
};

const AUTO_DISMISS_MS = 4000;

type Item = { id: number; message: string; variant: ToastVariant; shownAt: number };

let items: Item[] = [];
let nextId = 0;
const listeners = new Set<(list: Item[]) => void>();
const emit = () => listeners.forEach((fn) => fn(items));

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export function toast(message: string, variant: ToastVariant = "default") {
  const same = items.find((t) => t.message === message && t.variant === variant);
  items = same ? items.map((t) => (t === same ? { ...t, shownAt: Date.now() } : t)) : [...items, { id: ++nextId, message, variant, shownAt: Date.now() }];
  emit();
}

// 받침에 따라 을/를
function eulreul(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (code >= 0 && code <= 11171 && code % 28 ? "을" : "를");
}

// 입력칸 검사(required·type=email·minLength·pattern) 실패를 브라우저 말풍선(브라우저마다 말투·모양이 다름) 대신 알림으로
// 한국어가 아니면 칸 이름에 붙는 조사를 못 만들어 이름 없는 문장, 그 밖은 브라우저 문장(브라우저 언어로 나옴)
function invalidMessage(el: HTMLInputElement) {
  const v = el.validity;
  if (getLang() !== "ko") {
    if (v.valueMissing) return t("빈칸을 채워 주세요");
    if (v.typeMismatch && el.type === "email") return t("이메일 형식이 아니에요..");
    return el.validationMessage;
  }
  const label = el.labels?.[0]?.textContent?.trim() || el.getAttribute("aria-label") || "";
  if (v.valueMissing) return label ? `${eulreul(label)} 입력해 주세요` : "빈칸을 채워 주세요";
  if (v.typeMismatch && el.type === "email") return "이메일 형식이 아니에요..";
  if (v.tooShort) return `${el.minLength}자 이상 입력해 주세요`;
  if (v.patternMismatch) return label ? `${eulreul(label)} 형식에 맞게 입력해 주세요` : "형식에 맞게 입력해 주세요";
  return el.validationMessage;
}

/** layout 에 하나. popover(맨 위 층)로 띄워 열린 모달 위에도 보인다 — 새 알림이 오면 다시 열어 가장 위에 */
export function Toaster() {
  const tr = useT();
  const [list, setList] = useState<Item[]>(items);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (list.length > 0) el.showPopover();
  }, [list]);

  useEffect(() => {
    listeners.add(setList);
    // 한 번 제출에 틀린 칸마다 invalid 가 와서 첫 칸만 알리고 그 칸으로 포커스(기본 동작을 막으면 브라우저가 포커스를 안 옮김)
    let busy = false;
    const onInvalid = (e: Event) => {
      const el = e.target as HTMLInputElement;
      e.preventDefault();
      if (busy) return;
      busy = true;
      queueMicrotask(() => (busy = false));
      el.focus();
      toast(invalidMessage(el), "danger");
    };
    document.addEventListener("invalid", onInvalid, true);
    return () => {
      listeners.delete(setList);
      document.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  return (
    <div
      ref={box}
      popover="manual"
      role="region"
      aria-label={tr("알림")}
      className="pointer-events-none fixed top-[calc(3.5rem+var(--spacing-inline))] right-group bottom-auto left-auto m-0 flex-col items-end gap-inline overflow-visible border-0 bg-transparent p-0 [&:popover-open]:flex"
    >
      {list.map((t) => (
        <Bubble key={t.id} item={t} />
      ))}
    </div>
  );
}

// 오른쪽 위는 눈에 잘 안 들어와 움직임으로 알린다 — 오른쪽에서 밀려 들어오고, 실패는 시소처럼 두 번 흔든다(같은 문구가 다시 오면 다시). 움직임 줄이기 설정이면 없음
const SLIDE_IN: Keyframe[] = [
  { opacity: 0, transform: "translateX(16px)" },
  { opacity: 1, transform: "none" },
];
const SHAKE: Keyframe[] = [0, 2, -2, 2, -2, 0].map((deg) => ({ transform: `rotate(${deg}deg)` }));

function Bubble({ item }: { item: Item }) {
  const tr = useT();
  const el = useRef<HTMLDivElement>(null);
  const shown = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(item.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [item.id, item.shownAt]);

  useEffect(() => {
    const node = el.current;
    if (!node?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const first = !shown.current;
    shown.current = true;
    const shake = () => node.animate(SHAKE, { duration: 300, easing: "ease-in-out" });
    if (first) {
      const slide = node.animate(SLIDE_IN, { duration: 150, easing: "ease-out" });
      if (item.variant === "danger") slide.onfinish = shake;
    } else if (item.variant === "danger") shake();
  }, [item.shownAt, item.variant]);

  return (
    <div
      ref={el}
      role="status"
      className={cn("pointer-events-auto flex w-max max-w-[min(32rem,calc(100vw-2rem))] items-center gap-inline rounded-md border px-[10px] py-[6px] text-sm leading-5", variantClass[item.variant])}
    >
      <span className="flex-1 break-keep">{item.message}</span>
      <button type="button" onClick={() => dismiss(item.id)} title={tr("닫기")} aria-label={tr("닫기")} className="relative -mr-tight shrink-0 opacity-60 transition-opacity after:absolute after:-inset-tight hover:opacity-100">
        <X className="size-3.5" />
      </button>
    </div>
  );
}
