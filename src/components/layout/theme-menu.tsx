"use client";

import { useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  COLORS,
  endPreview,
  previewColor,
  previewTheme,
  readColor,
  readTheme,
  saveColor,
  saveTheme,
  type ColorChoice,
  type ThemeChoice,
} from "@/lib/theme";
import { LANGS, setLang, useLang, useT, type Lang, type Word } from "@/lib/i18n";

const MODES: { value: ThemeChoice; label: Word; icon: typeof Sun }[] = [
  { value: "system", label: "기기 설정", icon: Monitor },
  { value: "light", label: "밝게", icon: Sun },
  { value: "dark", label: "어둡게", icon: Moon },
];

/** 헤더의 화면 모드·색 테마 버튼 — 아이콘은 지금 화면(밝음·어두움)을 CSS 로 보여 줘서 서버·브라우저 첫 그림이 같다
 *  줄에 마우스를 올리거나 키보드로 옮기면 화면에 바로 그려 본다(저장은 누를 때만). 고르지 않고 묶음을 벗어나거나 메뉴를 닫으면 원래대로 */
/** size·className: 윈도우 앱 창 위 줄에선 다른 버튼과 같게(components/tools/app-bar.ts) — 헤더는 기본 크기 */
export function ThemeMenu({ size = "icon", className }: { size?: "icon" | "icon-sm"; className?: string } = {}) {
  const [mode, setMode] = useState<ThemeChoice>("system");
  const [color, setColor] = useState<ColorChoice>("lavender");
  const lang = useLang();
  const t = useT();

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) return endPreview();
        setMode(readTheme());
        setColor(readColor());
      }}
    >
      <DropdownMenuTrigger render={<Button variant="ghost" size={size} aria-label={t("화면 설정")} title={t("화면 설정")} className={className} />}>
        {/* 해·달은 CSS 로 바꾼다 — 상태로 고르면 그리기 전에 붙는 어두운 화면과 어긋나 한 번 깜빡인다 */}
        {/* eslint-disable-next-line no-restricted-syntax */}
        <Sun className="dark:hidden" />
        {/* eslint-disable-next-line no-restricted-syntax */}
        <Moon className="hidden dark:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("화면 모드")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onPointerLeave={endPreview}
            value={mode}
            onValueChange={(value) => {
              setMode(value as ThemeChoice);
              saveTheme(value as ThemeChoice);
            }}
          >
            {MODES.map(({ value, label, icon: Icon }) => (
              <DropdownMenuRadioItem
                key={value}
                value={value}
                closeOnClick // 고르면 닫기(라디오 줄은 기본이 안 닫힘)
                onPointerEnter={() => previewTheme(value)}
                onFocus={() => previewTheme(value)}
              >
                <Icon />
                {t(label)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("테마")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            onPointerLeave={endPreview}
            value={color}
            onValueChange={(value) => {
              setColor(value as ColorChoice);
              saveColor(value as ColorChoice);
            }}
          >
            {COLORS.map(({ value, label }) => (
              <DropdownMenuRadioItem
                key={value}
                value={value}
                closeOnClick // 고르면 닫기(라디오 줄은 기본이 안 닫힘)
                onPointerEnter={() => previewColor(value)}
                onFocus={() => previewColor(value)}
              >
                {/* 색 점 — 그 테마의 도구 아이콘 색(사용자 11-18). data-color 가 이 점 안에서만 테마 값을 바꾼다 */}
                <span aria-hidden data-color={value} className="size-4 shrink-0 rounded-full bg-primary-icon" />
                {t(label)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {/* 언어는 미리 보기 없이 누를 때만 — 글자가 줄마다 바뀌면 메뉴가 흔들린다. 이름은 그 언어로 */}
          <DropdownMenuLabel>{t("언어")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={lang} onValueChange={(value) => setLang(value as Lang)}>
            {LANGS.map(({ value, label }) => (
              <DropdownMenuRadioItem key={value} value={value} closeOnClick lang={value}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
