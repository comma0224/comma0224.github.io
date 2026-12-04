"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { T, useT } from "@/lib/i18n";

// 모달(옛 사이트 모양 — 사용자 11-18): 머리 줄(제목 + ✕)·본문·아래 버튼 줄. PC 는 가운데 상자 + 흐린 뒤 화면(사용자 11-17), 휴대폰(768px 아래)은 화면 전체.
// 내용이 길면 본문만 스크롤된다(스크롤 막대가 머리 줄·버튼 줄까지 올라가지 않게 — 사용자 11-18). 그래서 ModalHeader·ModalBody·ModalFooter 는 Modal 바로 아래에 둔다
// 열고 닫기·Esc·포커스 가두기·뒤 화면 스크롤 막기는 Base UI. 쓰는 법:
//   <Modal open={open} onClose={close} size="sm"><ModalHeader title="일정 삭제" /><ModalBody>…</ModalBody><ModalFooter>…</ModalFooter></Modal>

const sizeClass = { sm: "md:max-w-[420px]", md: "md:max-w-[640px]", lg: "md:max-w-[960px]" };

export function Modal({ open, onClose, size = "md", label, backdropClose = true, className, children }: {
  open: boolean;
  onClose: () => void;
  size?: keyof typeof sizeClass;
  /** 제목(ModalHeader)이 없는 모달이면 화면 낭독기 이름 */
  label?: string;
  /** false 면 바깥을 눌러도 안 닫힌다 — 긴 글을 쓰는 창(쓰던 글이 사라지지 않게). Esc·✕·취소는 그대로 */
  backdropClose?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()} disablePointerDismissal={!backdropClose}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 isolate z-50 bg-black/30 duration-100 supports-backdrop-filter:backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          ref={popup}
          aria-label={label}
          // 열면 본문의 첫 입력칸으로(머리 줄 ✕ 가 아니라) — 입력칸이 없으면 Base UI 기본(첫 버튼)
          initialFocus={() => popup.current?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]),textarea,[contenteditable=true]") ?? true}
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden bg-background text-sm outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
            "md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-2rem)] md:w-[calc(100%-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-md md:border md:data-open:zoom-in-95 md:data-closed:zoom-out-95",
            "max-md:inset-0 max-md:h-dvh",
            sizeClass[size],
            className,
          )}
        >
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** 머리 줄 — 제목 + 닫기. 본문만 스크롤되어 늘 위에 있다 */
export function ModalHeader({ title }: { title: ReactNode }) {
  const t = useT();
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-inline border-b bg-background pr-inline pl-group">
      <DialogPrimitive.Title className="font-medium">{title}</DialogPrimitive.Title>
      <DialogPrimitive.Close render={<Button variant="ghost" size="icon-sm" title={t("닫기")} aria-label={t("닫기")} />}>
        <X />
      </DialogPrimitive.Close>
    </div>
  );
}

/** 본문 — 길면 여기만 스크롤. 휴대폰(화면 전체 창)에선 남은 높이를 채워 아래 버튼 줄이 화면 아래에 */
export function ModalBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex min-h-0 flex-col gap-group overflow-y-auto p-group max-md:flex-1", className)} {...props} />;
}

/** 아래 버튼 줄 — 오른쪽에 모아 둔다(가장 중요한 동작은 맨 오른쪽 채운 버튼). 본문만 스크롤되어 늘 아래에 있다 */
export function ModalFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex shrink-0 justify-end gap-inline border-t bg-background px-group py-inline", className)} {...props} />;
}

/** 닫기만 하는 버튼(취소 등) — 모달 안 어디서든 */
export const ModalClose = DialogPrimitive.Close;

/**
 * 확인 창 — 지우기처럼 되돌릴 수 없는 일을 한 번 더 묻는다(취소 + 위험 버튼). 기본은 '삭제'·위험 버튼, 받기처럼 위험하지 않으면 danger={false}.
 * onConfirm 이 끝나면 닫고, 실패하면(던지면) 창을 둔 채 오류를 알림으로 — 도는 동안 버튼을 막아 두 번 눌리지 않게.
 * 본문(children)엔 대상·결과 한 줄, 필요하면 입력칸(비밀번호 다시 등)도
 */
export function ConfirmDialog({ open, title, children, confirmLabel = <T w="삭제" />, danger = true, disabled, onConfirm, onClose }: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel?: ReactNode;
  danger?: boolean;
  /** 확인 버튼을 막는다(본문 입력칸이 비었을 때 등) */
  disabled?: boolean;
  onConfirm: () => unknown;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} size="sm">
      <ModalHeader title={title} />
      {children && <ModalBody>{children}</ModalBody>}
      <ModalFooter>
        <ModalClose render={<Button variant="outline" />}>
          <T w="취소" />
        </ModalClose>
        <Button variant={danger ? "destructive" : "default"} disabled={busy || disabled} onClick={() => void confirm()}>
          {confirmLabel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
