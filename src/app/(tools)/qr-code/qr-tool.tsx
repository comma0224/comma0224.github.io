"use client";

import type { QRCodeErrorCorrectionLevel } from "qrcode";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { ColorField } from "@/components/color-field";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contrastRatio, isLighter } from "@/lib/color";
import { download } from "@/lib/download";
import { cn } from "@/lib/utils";
import { type DotStyle, layout, prepareLogo, toPng, toSvg } from "./qr";

type Mode = "text" | "wifi";
type Security = "WPA" | "WEP" | "nopass";

const MODES = [{ value: "text", label: "주소·글자" }, { value: "wifi", label: "Wi-Fi" }] as const;
const STYLES = [{ value: "square", label: "사각" }, { value: "rounded", label: "둥근 사각" }] as const;
const LEVELS = [{ value: "L", label: "낮음" }, { value: "M", label: "보통" }, { value: "Q", label: "높음" }, { value: "H", label: "최고" }] as const;
const SECURITY = [{ value: "WPA", label: "WPA/WPA2/WPA3" }, { value: "WEP", label: "WEP" }, { value: "nopass", label: "비밀번호 없음" }] as const;

// Wi-Fi QR 표준 형식 — 특수문자(\ ; , : ")는 \ 로 이스케이프
const escapeWifi = (v: string) => v.replace(/([\;,:"])/g, "\\$1");
const wifiText = (ssid: string, password: string, security: Security) =>
  ssid ? `WIFI:T:${security};S:${escapeWifi(ssid)};${security === "nopass" ? "" : `P:${escapeWifi(password)};`};` : "";

function fileName(content: string) {
  let base = content.trim().slice(0, 24);
  try {
    base = new URL(content.trim()).hostname.replace(/^www\./, "");
  } catch {}
  return base.replace(/[^a-zA-Z0-9가-힣]+/g, "-").replace(/^-|-$/g, "") || "qr-code";
}

type Image = { key: string; png: string; svg: string } | { key: string; error: string };

export function QrTool() {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("https://comma0224.github.io/");
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState<Security>("WPA");
  const [size, setSize] = useState(512);
  const [margin, setMargin] = useState(4);
  const [level, setLevel] = useState<QRCodeErrorCorrectionLevel>("M");
  const [dark, setDark] = useState("#111827");
  const [light, setLight] = useState("#ffffff");
  const [style, setStyle] = useState<DotStyle>("square");
  const [logo, setLogo] = useState<string | null>(null);
  const [image, setImage] = useState<Image | null>(null);

  const content = mode === "text" ? text.trim() : wifiText(ssid, password, security);
  const key = JSON.stringify([content, size, margin, level, dark, light, style, logo]);
  const current = image?.key === key && content ? image : null;
  const ratio = contrastRatio(dark, light);

  useEffect(() => {
    if (!content) return;
    const options = { size, margin, level, dark, light, style, logo };
    let stale = false;
    let l: ReturnType<typeof layout>;
    try {
      l = layout(content, options);
    } catch {
      queueMicrotask(() => !stale && setImage({ key, error: "내용이 너무 길어요.. 글자를 줄이거나 오류 복원을 낮춰 주세요" }));
      return () => {
        stale = true;
      };
    }
    toPng(l, options)
      .then((png) => !stale && setImage({ key, png, svg: toSvg(l, options) }))
      .catch(() => !stale && setImage({ key, error: "QR 코드를 그리지 못했어요.." }));
    return () => {
      stale = true;
    };
  }, [key, content, size, margin, level, dark, light, style, logo]);

  async function pickLogo(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("이미지 파일만 넣을 수 있어요..", "warning");
    try {
      setLogo(await prepareLogo(file));
      setLevel("H"); // 로고가 가린 칸을 되살리려면 최고여야 잘 읽힌다
    } catch {
      toast("이미지를 읽지 못했어요..", "danger");
    }
  }

  const savePng = async (png: string) => download(await (await fetch(png)).blob(), `${fileName(content)}.png`);

  return (
    <Columns>
      <Section title="내용" action={<Segmented options={MODES} value={mode} onChange={setMode} label="내용 종류" />}>
        {mode === "text" ? (
          <Textarea aria-label="내용" rows={4} value={text} placeholder="주소나 글자" onChange={(e) => setText(e.target.value)} />
        ) : (
          <div className="flex flex-col gap-group">
            <Labeled label="Wi-Fi 이름"><Input value={ssid} onChange={(e) => setSsid(e.target.value)} /></Labeled>
            <div className="grid gap-group @md:grid-cols-2">
              <Labeled label="비밀번호"><Input value={password} disabled={security === "nopass"} onChange={(e) => setPassword(e.target.value)} /></Labeled>
              <Labeled label="보안 방식"><Pick options={SECURITY} value={security} onChange={setSecurity} /></Labeled>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[auto_1fr_3.5rem] items-center gap-x-group gap-y-inline text-sm">
          <span>크기</span>
          <Range min={128} max={1024} step={32} value={size} onChange={(e) => setSize(Number(e.target.value))} aria-label="크기" />
          <span className="text-right font-mono text-xs tabular-nums">{size}px</span>
          <span>여백</span>
          <Range min={0} max={8} value={margin} onChange={(e) => setMargin(Number(e.target.value))} aria-label="여백" />
          <span className="text-right font-mono text-xs tabular-nums">{margin}칸</span>
        </div>
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <span className="w-16">점 모양</span>
          <Segmented options={STYLES} value={style} onChange={setStyle} label="점 모양" />
        </div>
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <span className="w-16">오류 복원</span>
          <Segmented options={LEVELS} value={level} onChange={setLevel} label="오류 복원" />
        </div>
        <div className="grid gap-group text-sm @md:grid-cols-2">
          <Labeled label="무늬"><ColorField label="무늬" value={dark} onChange={setDark} /></Labeled>
          <Labeled label="배경"><ColorField label="배경" value={light} onChange={setLight} /></Labeled>
        </div>
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <span className="w-16">가운데 로고</span>
          {logo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- 고른 로고 미리보기 */}
              <img src={logo} alt="로고" className="size-8 rounded-md border object-contain" />
              <Button size="sm" variant="ghost" onClick={() => setLogo(null)}><X aria-hidden />빼기</Button>
            </>
          ) : (
            <FileButton accept="image/*" label="이미지" onFile={(f) => void pickLogo(f)} />
          )}
        </div>
        {logo && level !== "H" && <Notice>로고를 넣으면 오류 복원을 최고로 해야 잘 읽혀요</Notice>}
        {ratio < 3 ? <Notice>무늬와 배경의 대비가 낮아 잘 안 읽힐 수 있어요</Notice> : isLighter(dark, light) && <Notice>무늬가 배경보다 밝으면 못 읽는 기기가 있어요</Notice>}
      </Section>

      <Section title="미리보기">
        {current && "error" in current ? (
          <Notice variant="danger">{current.error}</Notice>
        ) : current ? (
          <>
            <div className="flex justify-center rounded-md border p-group">
              {/* eslint-disable-next-line @next/next/no-img-element -- 만든 data URL 이미지 */}
              <img src={current.png} alt="QR 코드" className={cn("h-auto w-full max-w-64", style === "square" && "[image-rendering:pixelated]")} />
            </div>
            <div className="flex flex-wrap gap-inline">
              <Button size="sm" onClick={() => void savePng(current.png)}>PNG 저장</Button>
              <Button size="sm" variant="outline" onClick={() => download(new Blob([current.svg], { type: "image/svg+xml" }), `${fileName(content)}.svg`)}>SVG 저장</Button>
            </div>
          </>
        ) : null}
      </Section>
    </Columns>
  );
}
