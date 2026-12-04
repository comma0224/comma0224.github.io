// PDF 합치기·나누기 (pdf-lib) + 페이지 미리보기 (pdf.js) — 모두 브라우저 안에서

import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { zip } from '@/lib/zip';

/** 앞을 0 으로 채운 쪽 번호 — 파일 이름이 차례대로 정렬되게 */
export const pageName = (n: number, digits: number) => { const s = String(n); return s.length < digits ? '0'.repeat(digits - s.length) + s : s; };

export const MAX_BYTES = 100 * 1024 * 1024;

let pdfjs: Promise<typeof import('pdfjs-dist/legacy/build/pdf.mjs')> | null = null;

// pdf.js 는 커서 처음 미리보기를 그릴 때 불러온다. 해석은 Worker 에서
// legacy 빌드: 기본 빌드는 아주 최신 기능(Map.getOrInsertComputed 등)을 써서 조금 오래된 브라우저에선 그리지 못함
function loadPdfjs() {
  pdfjs ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => {
    // 정적 내보내기가 Worker 파일을 묶지 못해 같은 판의 CDN Worker 를 쓴다
    m.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${m.version}/legacy/build/pdf.worker.min.mjs`;
    return m;
  });
  return pdfjs;
}

// 다 쓰면 close() 로 Worker 쪽 문서를 정리
export async function openPreview(data: Uint8Array): Promise<{ doc: PDFDocumentProxy; close: () => void }> {
  const lib = await loadPdfjs();
  // pdf.js 가 버퍼를 Worker 로 넘겨 비우므로 복사본을 줌
  const task = lib.getDocument({ data: data.slice() });
  return { doc: await task.promise, close: () => void task.destroy() };
}

// 페이지 그림 — 너비 width px (화면 배율 반영)
export async function renderPage(doc: PDFDocumentProxy, pageNumber: number, width: number) {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: (width * Math.min(2, window.devicePixelRatio || 1)) / base.width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport }).promise;
  page.cleanup();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
  if (!blob) throw new Error('미리보기를 만들지 못했어요..');
  return URL.createObjectURL(blob);
}

async function load(data: Uint8Array) {
  const { PDFDocument } = await import('pdf-lib');
  try {
    return await PDFDocument.load(data);
  } catch (e) {
    if (/encrypt/i.test((e as Error).message)) throw new Error('암호가 걸린 PDF 는 처리할 수 없어요..');
    throw new Error('PDF 를 읽지 못했어요..');
  }
}

export async function pageCount(data: Uint8Array) {
  return (await load(data)).getPageCount();
}

const pdfBlob = (bytes: Uint8Array) => new Blob([bytes.slice().buffer], { type: 'application/pdf' });

export async function merge(files: Uint8Array[]) {
  const { PDFDocument } = await import('pdf-lib');
  const out = await PDFDocument.create();
  for (const data of files) {
    const doc = await load(data);
    const pages = await out.copyPages(doc, doc.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  return pdfBlob(await out.save());
}

// pages: 0 부터 시작하는 페이지 번호 (적은 순서대로)
export async function extract(data: Uint8Array, pages: number[]) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await load(data);
  const out = await PDFDocument.create();
  (await out.copyPages(doc, pages)).forEach((p) => out.addPage(p));
  return pdfBlob(await out.save());
}

// 페이지마다 한 파일 → zip
export async function splitEach(data: Uint8Array, pages: number[], baseName: string) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await load(data);
  const files: [string, Uint8Array][] = [];
  const digits = String(doc.getPageCount()).length;
  for (const index of pages) {
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(doc, [index]);
    out.addPage(page);
    files.push([`${baseName}-${pageName(index + 1, digits)}.pdf`, await out.save()]);
  }
  return zip(files);
}

// '1-3, 5, 8-' → [0,1,2,4,7,8,…] (1부터 적고, 0부터 돌려줌). 틀리면 Error
export function parseRange(text: string, total: number) {
  const pages: number[] = [];
  for (const raw of text.split(',')) {
    const part = raw.trim();
    if (!part) continue;
    const m = /^(\d+)?\s*(-)?\s*(\d+)?$/.exec(part);
    if (!m || (!m[1] && !m[3])) throw new Error(`'${part}' 를 알 수 없어요..`);
    const from = Number(m[1] ?? 1);
    const to = m[2] ? Number(m[3] ?? total) : from;
    if (from > to) throw new Error(`'${part}' 는 앞 숫자가 더 작아야 해요..`);
    if (from < 1 || to > total) throw new Error(`'${part}' 는 1~${total} 페이지 안에서 적어 주세요..`);
    for (let p = from; p <= to; p++) pages.push(p - 1);
  }
  return [...new Set(pages)];
}

// [0,1,2,4] → '1-3, 5'
export function formatRange(pages: number[]) {
  const sorted = [...pages].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? String(sorted[i] + 1) : `${sorted[i] + 1}-${sorted[j] + 1}`);
    i = j;
  }
  return parts.join(', ');
}

// 페이지 → 이미지 파일 — dpi 기준 (PDF 1pt = 1/72 인치). JPG 는 흰 배경
export async function pageToImage(doc: PDFDocumentProxy, pageNumber: number, dpi: number, type: 'image/png' | 'image/jpeg') {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: dpi / 72 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport, background: type === 'image/jpeg' ? 'white' : undefined }).promise;
  page.cleanup();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error(`${pageNumber}쪽을 이미지로 만들지 못했어요..`);
  return new Uint8Array(await blob.arrayBuffer());
}

/** 목록에서 한 칸 위·아래로 옮긴 새 목록 (합치기·이미지→PDF 순서 바꾸기) */
export function moveItem<T>(list: T[], index: number, dir: -1 | 1) {
  const next = [...list];
  [next[index], next[index + dir]] = [next[index + dir], next[index]];
  return next;
}

// 이미지 여러 장 → PDF. 휴대폰 사진의 회전 정보(EXIF)를 반영해 다시 그린다 — JPG 는 JPG 로, 나머지(투명 가능)는 PNG 로
export type PageFit = 'a4' | 'image';
const A4: [number, number] = [595.28, 841.89];
const PX_TO_PT = 0.75; // 화면 1px = 0.75pt(96dpi)

export async function imagesToPdf(files: File[], fit: PageFit, onProgress: (done: number) => void) {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  for (const [i, file] of files.entries()) {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new Error(`${file.name} 을 열지 못했어요..`);
    }
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    (canvas.getContext('2d') as CanvasRenderingContext2D).drawImage(bitmap, 0, 0);
    bitmap.close();
    const jpeg = file.type === 'image/jpeg';
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, jpeg ? 'image/jpeg' : 'image/png', 0.92));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error(`${file.name} 을 넣지 못했어요..`);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const image = jpeg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
    const { width, height } = image;
    if (fit === 'image') {
      doc.addPage([width * PX_TO_PT, height * PX_TO_PT]).drawImage(image, { x: 0, y: 0, width: width * PX_TO_PT, height: height * PX_TO_PT });
    } else {
      // 가로 사진은 가로 A4, 비율을 지켜 가운데
      const [pw, ph] = width > height ? [A4[1], A4[0]] : A4;
      const scale = Math.min(pw / width, ph / height);
      doc.addPage([pw, ph]).drawImage(image, { x: (pw - width * scale) / 2, y: (ph - height * scale) / 2, width: width * scale, height: height * scale });
    }
    onProgress(i + 1);
  }
  return pdfBlob(await doc.save());
}
