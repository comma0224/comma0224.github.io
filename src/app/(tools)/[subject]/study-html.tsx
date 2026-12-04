"use client";

import { useEffect, useRef } from "react";
import { loadMermaid } from "@/components/kit/mermaid-view";
import { cn } from "@/lib/utils";

// 미리 그린 학습 글(설명·문제·해설) — 듣기 글(.say)엔 🔊, ```mermaid 는 그림으로(그릴 때만 mermaid 를 불러옴)
// 글은 우리 저장소에서 변환한 것이라 그대로 넣는다(scratch 변환기가 marked·KaTeX 로 미리 그림)

let seq = 0;

/** 읽어 주기 — 브라우저 음성(영어 en-US · 일본어 ja-JP). 서버로 보내지 않는다 */
export function speak(text: string, lang: string) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.9;
  const voice = synth.getVoices().find((v) => v.lang === lang);
  if (voice) u.voice = voice;
  synth.speak(u);
}

const SPEAKER = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/></svg>';
const LANG: Record<string, string> = { en: "en-US", ja: "ja-JP" };

export function StudyHtml({ html, className, inline }: { html: string; className?: string; inline?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    for (const el of box.querySelectorAll<HTMLElement>(".say:not([data-ready])")) {
      el.dataset.ready = "1";
      const said = el.dataset.say ?? el.textContent ?? "";
      const button = document.createElement("button");
      button.type = "button";
      button.title = "듣기";
      button.setAttribute("aria-label", el.dataset.say ? "듣기" : `${said} 듣기`);
      button.className = "say-button";
      button.innerHTML = SPEAKER;
      button.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        speak(said, LANG[el.lang] ?? "en-US");
      });
      el.append(button);
    }
    const blocks = [...box.querySelectorAll("pre > code.language-mermaid")];
    if (!blocks.length) return;
    let cancelled = false;
    void loadMermaid().then(async (mermaid) => {
      for (const code of blocks) {
        if (cancelled) return;
        try {
          const { svg } = await mermaid.render(`study-mmd-${++seq}`, code.textContent ?? "");
          const figure = document.createElement("div");
          figure.className = "study-figure";
          figure.innerHTML = svg; // securityLevel strict 로 그린 SVG
          const el = figure.querySelector("svg");
          const width = Number(el?.getAttribute("viewBox")?.split(/\s+/)[2]);
          if (el && width > 480) el.style.minWidth = `${Math.min(width, 720)}px`; // 좁은 화면에선 줄이지 않고 상자 안에서 옆으로
          code.parentElement?.replaceWith(figure);
        } catch {
          document.getElementById(`dstudy-mmd-${seq}`)?.remove();
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  const Tag = inline ? "span" : "div";
  return <Tag key={html} ref={ref} className={cn(!inline && "rich-text study-text", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
