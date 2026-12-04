"use client";

import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { IntInput } from "@/components/kit/int-input";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { bytes } from "@/lib/format";
import { baseName, CHECKER, loadImage } from "@/lib/image";
import { cn } from "@/lib/utils";
import { convertImage, type Crop, cropPixels, ICO_SIZES, NO_TURN, orient, type Orientation, type OutputFormat, type Turn } from "./convert";
import { CropBox } from "./crop-box";

const FORMATS = [
  { value: "png", label: "PNG", ext: "png", mime: "image/png" },
  { value: "jpeg", label: "JPG", ext: "jpg", mime: "image/jpeg" },
  { value: "webp", label: "WEBP", ext: "webp", mime: "image/webp" },
  { value: "ico", label: "ICO", ext: "ico", mime: "image/x-icon" },
] as const satisfies readonly { value: OutputFormat; label: string; ext: string; mime: string }[];
const RATIOS = [
  { value: "free", label: "자유", ratio: null },
  { value: "1:1", label: "1:1", ratio: 1 },
  { value: "4:3", label: "4:3", ratio: 4 / 3 },
  { value: "3:4", label: "3:4", ratio: 3 / 4 },
  { value: "16:9", label: "16:9", ratio: 16 / 9 },
] as const;
type RatioKey = (typeof RATIOS)[number]["value"];
const MAX_WIDTH = 8192;
const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

type Source = { file: File; bitmap: ImageBitmap; url: string };
type Result = { key: string; blob: Blob; url: string };
type Oriented = { key: string; bitmap: ImageBitmap; url: string };

// 비율에 맞는 가장 큰 가운데 영역
function fitCrop(size: { width: number; height: number }, ratio: number | null): Crop {
  if (!ratio) return FULL;
  const w = Math.min(size.width, size.height * ratio);
  const h = w / ratio;
  return { x: (1 - w / size.width) / 2, y: (1 - h / size.height) / 2, w: w / size.width, h: h / size.height };
}
const isIdentity = (o: Orientation) => o.turn === 0 && !o.flipX && !o.flipY;
const pressed = "aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text";

export function ConverterTool() {
  const [source, setSource] = useState<Source | null>(null);
  const [format, setFormat] = useState<OutputFormat>("webp");
  const [quality, setQuality] = useState(85);
  // 너비는 자르기·회전한 크기(dims)가 바뀌면 그 너비로 돌아간다
  const [widthState, setWidthState] = useState({ dims: "", value: 0 });
  const [result, setResult] = useState<Result | null>(null);
  const [orientation, setOrientation] = useState<Orientation>(NO_TURN);
  const [oriented, setOriented] = useState<Oriented | null>(null);
  const [cropOn, setCropOn] = useState(false);
  const [ratioKey, setRatioKey] = useState<RatioKey>("free");
  const [crop, setCrop] = useState<Crop>(FULL);

  const info = FORMATS.find((f) => f.value === format)!;
  const lossy = format === "jpeg" || format === "webp";

  // 회전·뒤집기한 원본(그대로면 원본 그대로)
  const orientKey = source ? JSON.stringify([source.url, orientation]) : "";
  const view = !source ? null : isIdentity(orientation) ? { bitmap: source.bitmap, url: source.url } : oriented?.key === orientKey ? oriented : null;
  const area = view ? (cropOn ? cropPixels(view.bitmap, crop) : { x: 0, y: 0, w: view.bitmap.width, h: view.bitmap.height }) : null;
  const dims = area ? `${orientKey}|${area.w}x${area.h}` : "";
  const width = widthState.dims === dims ? widthState.value : Math.min(area?.w ?? 0, MAX_WIDTH);
  const setWidth = (value: number) => setWidthState({ dims, value });

  const key = view && area ? JSON.stringify([orientKey, area, format, lossy ? quality : 0, width]) : "";
  const current = result?.key === key ? result : null;

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      clear();
      setSource({ file, bitmap, url: URL.createObjectURL(file) });
      setOrientation(NO_TURN);
      setCropOn(false);
      setCrop(FULL);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  usePastedFile("image/", (f) => void pick(f));

  // 원본·회전본의 비트맵과 주소를 풀어 둔다(큰 이미지는 메모리를 많이 쓴다)
  function clear() {
    source?.bitmap.close();
    if (source) URL.revokeObjectURL(source.url);
    if (oriented) {
      oriented.bitmap.close();
      URL.revokeObjectURL(oriented.url);
    }
    setOriented(null);
    setSource(null);
  }

  // 회전·뒤집기는 한 번만 그려 두고 자르기·변환에 쓴다
  useEffect(() => {
    if (!source || isIdentity(orientation)) return;
    let stale = false;
    orient(source.bitmap, orientation)
      .then(async (bitmap) => {
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
        if (stale || !blob) return bitmap.close();
        setOriented((prev) => {
          if (prev) {
            prev.bitmap.close();
            URL.revokeObjectURL(prev.url);
          }
          return { key: orientKey, bitmap, url: URL.createObjectURL(blob) };
        });
      })
      .catch(() => !stale && toast("이미지를 돌리지 못했어요..", "danger"));
    return () => {
      stale = true;
    };
  }, [orientKey, source, orientation]);

  // 밀대·자르기 영역을 움직이는 동안은 기다렸다가 멈추면 바꾼다(큰 이미지도 끊기지 않게)
  useEffect(() => {
    if (!view || !area || width < 1) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const full = area.w === view.bitmap.width && area.h === view.bitmap.height;
      const base = full ? view.bitmap : await createImageBitmap(view.bitmap, area.x, area.y, area.w, area.h);
      convertImage(base, format, quality / 100, Math.min(width, MAX_WIDTH))
        .finally(() => base !== view.bitmap && base.close())
        .then((blob) => {
          if (stale) return;
          setResult((prev) => {
            if (prev) URL.revokeObjectURL(prev.url);
            return { key, blob, url: URL.createObjectURL(blob) };
          });
        })
        .catch(() => !stale && toast("바꾸지 못했어요..", "danger"));
    }, 200);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key 에 view·area·형식·너비가 모두 들어 있다
  }, [key]);

  const diff = current && source ? Math.round((current.blob.size / source.file.size - 1) * 100) : 0;
  const ratio = RATIOS.find((r) => r.value === ratioKey)!.ratio;
  const size = view ? { width: view.bitmap.width, height: view.bitmap.height } : null;

  function rotate(dir: 1 | -1) {
    // 한쪽만 뒤집힌 상태에서는 화면 기준으로 같은 방향이 되게 반대로 돌린다
    const d = orientation.flipX !== orientation.flipY ? -dir : dir;
    setOrientation({ ...orientation, turn: ((((orientation.turn + d * 90) % 360) + 360) % 360) as Turn });
    if (size) setCrop(fitCrop({ width: size.height, height: size.width }, ratio)); // 가로·세로가 바뀌어 자르기 영역은 새로
  }
  function flip(axis: "flipX" | "flipY") {
    setOrientation({ ...orientation, [axis]: !orientation[axis] });
    setCrop((c) => (axis === "flipX" ? { ...c, x: 1 - c.x - c.w } : { ...c, y: 1 - c.y - c.h }));
  }
  function chooseRatio(k: RatioKey) {
    setRatioKey(k);
    const value = RATIOS.find((r) => r.value === k)!.ratio;
    if (size && value) setCrop(fitCrop(size, value));
  }

  const outHeight = Math.max(1, Math.round(((area?.h ?? 0) * width) / (area?.w || 1)));

  return (
    <Columns>
      <Section title="원본" action={source && <Button size="sm" variant="ghost" onClick={clear}>다른 이미지</Button>}>
        {source ? (
          <>
            <div className={cn("flex min-h-40 items-center justify-center rounded-md border p-tight", CHECKER)}>
              {!view || !size ? (
                <Spinner size="sm" />
              ) : cropOn ? (
                <CropBox src={view.url} size={size} crop={crop} ratio={ratio} onChange={setCrop} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- 고른 파일
                <img src={view.url} alt="원본" className="max-h-72 max-w-full object-contain" />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-inline">
              <Button size="icon-sm" variant="outline" aria-label="왼쪽으로 돌리기" title="왼쪽으로 돌리기" onClick={() => rotate(-1)}><RotateCcw aria-hidden /></Button>
              <Button size="icon-sm" variant="outline" aria-label="오른쪽으로 돌리기" title="오른쪽으로 돌리기" onClick={() => rotate(1)}><RotateCw aria-hidden /></Button>
              <Button size="sm" variant="outline" className={pressed} aria-pressed={orientation.flipX} onClick={() => flip("flipX")}><FlipHorizontal2 aria-hidden />좌우</Button>
              <Button size="sm" variant="outline" className={pressed} aria-pressed={orientation.flipY} onClick={() => flip("flipY")}><FlipVertical2 aria-hidden />상하</Button>
              <Button size="sm" variant="outline" className={pressed} aria-pressed={cropOn} disabled={!size}
                onClick={() => {
                  if (!cropOn && size) setCrop(fitCrop(size, ratio));
                  setCropOn(!cropOn);
                }}>
                자르기
              </Button>
              {!isIdentity(orientation) && (
                <Button size="sm" variant="ghost" onClick={() => { setOrientation(NO_TURN); setCrop(fitCrop({ width: source.bitmap.width, height: source.bitmap.height }, ratio)); }}>되돌리기</Button>
              )}
            </div>
            {cropOn && (
              <div className="flex flex-wrap items-center gap-inline">
                <Segmented options={RATIOS} value={ratioKey} onChange={chooseRatio} label="자르기 비율" />
                {area && <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">{area.w}×{area.h}</span>}
              </div>
            )}
            <p className="text-xs break-all text-muted-foreground">{source.file.name} · {source.bitmap.width}×{source.bitmap.height} · {bytes(source.file.size)}</p>
          </>
        ) : (
          <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>이미지 놓기 · 고르기 · 붙여 넣기</FileDrop>
        )}
      </Section>

      <Section title="변환" action={<Segmented options={FORMATS} value={format} onChange={setFormat} label="형식" />}>
        {source && (
          <>
            {format !== "ico" && (
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-group gap-y-inline text-sm">
                {lossy && (
                  <>
                    <span>품질</span>
                    <Range min={10} max={100} step={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} aria-label="품질" />
                    <span className="w-24 text-right font-mono text-xs tabular-nums">{quality}%</span>
                  </>
                )}
                <span>너비</span>
                <Range min={Math.min(16, area?.w ?? 16)} max={Math.min(area?.w ?? 16, MAX_WIDTH)} value={width} onChange={(e) => setWidth(Number(e.target.value))} aria-label="너비" />
                <span className="flex w-24 items-center gap-tight text-xs"><IntInput aria-label="너비(px)" min={1} max={MAX_WIDTH} value={width} onChange={setWidth} />px</span>
              </div>
            )}
            {current ? (
              <>
                <div className={cn("flex justify-center rounded-md border p-tight", CHECKER)}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 바꾼 결과 */}
                  <img src={current.url} alt="바꾼 결과" className="max-h-72 max-w-full object-contain" />
                </div>
                <p className="text-xs text-muted-foreground">
                  {format === "ico" ? `${ICO_SIZES.filter((s) => s <= Math.max(area?.w ?? 0, area?.h ?? 0, 16)).join("·")}px` : `${width}×${outHeight}`}
                  {" · "}{bytes(current.blob.size)}
                  <span className={diff <= 0 ? "text-primary-text" : "text-warning"}> ({diff > 0 ? "+" : ""}{diff}%)</span>
                </p>
                {current.blob.type !== info.mime && <Notice>이 브라우저는 {info.label} 저장을 지원하지 않아 {current.blob.type} 로 만들었어요..</Notice>}
                <Button size="sm" className="self-start" onClick={() => download(current.blob, `${baseName(source.file.name)}.${info.ext}`)}>저장</Button>
              </>
            ) : (
              <div className="flex min-h-40 items-center justify-center gap-inline text-sm text-muted-foreground"><Spinner size="sm" /> 바꾸고 있어요.</div>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
