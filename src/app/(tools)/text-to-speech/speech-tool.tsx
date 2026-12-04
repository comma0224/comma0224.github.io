"use client";

import { Pause, Play, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { byText, dec, num } from "@/lib/format";
import { localValue, readFields } from "@/lib/local-value";

type Lang = "ko" | "en" | "ja" | "all";
type Status = "idle" | "speaking" | "paused";
const LANGS = [{ value: "ko", label: "한국어" }, { value: "en", label: "영어" }, { value: "ja", label: "일본어" }, { value: "all", label: "전체" }] as const;
const DEFAULT = { lang: "ko" as Lang, voice: "", rate: 1, pitch: 1 };
const store = localValue("text-to-speech:settings", DEFAULT, readFields(DEFAULT, {
  lang: (v) => LANGS.some((l) => l.value === v), rate: (v) => v >= 0.5 && v <= 2, pitch: (v) => v >= 0.5 && v <= 2,
}));
const MAX_LENGTH = 5000;
const NONE = "-";

// 긴 글은 문장 단위로 끊어 차례로 읽는다 — 한 번에 길게 넘기면 일부 브라우저가 중간에 멈춤
function sentences(text: string) {
  const out: string[] = [];
  for (const p of (text.match(/[^.!?。\n]+[.!?。]*\s*/g) ?? []).map((s) => s.trim()).filter(Boolean)) {
    for (let i = 0; i < p.length; i += 200) out.push(p.slice(i, i + 200));
  }
  return out;
}

export function SpeechTool() {
  const settings = store.use();
  const [text, setText] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ok, setOk] = useState(true);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState({ at: 0, total: 0 });

  // 목소리 목록은 늦게 채워지는 브라우저가 있어 voiceschanged 를 기다린다. 화면을 떠나면 읽기를 멈춤
  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      const id = setTimeout(() => setOk(false));
      return () => clearTimeout(id);
    }
    const load = () => setVoices(speechSynthesis.getVoices());
    const id = setTimeout(load);
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      clearTimeout(id);
      speechSynthesis.removeEventListener("voiceschanged", load);
      speechSynthesis.cancel();
    };
  }, []);

  const list = voices.filter((v) => settings.lang === "all" || v.lang.toLowerCase().startsWith(settings.lang)).sort((a, b) => byText(a.lang, b.lang) || byText(a.name, b.name));
  const voice = list.find((v) => v.voiceURI === settings.voice) ?? list[0];
  const save = (patch: Partial<typeof DEFAULT>) => store.set({ ...settings, ...patch });

  function speak() {
    const parts = sentences(text);
    if (!parts.length) return;
    speechSynthesis.cancel();
    setProgress({ at: 0, total: parts.length });
    setStatus("speaking");
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.rate = settings.rate;
      u.pitch = settings.pitch;
      u.onstart = () => setProgress({ at: i + 1, total: parts.length });
      if (i === parts.length - 1) u.onend = () => setStatus("idle");
      u.onerror = (e) => { if (e.error !== "canceled" && e.error !== "interrupted") setStatus("idle"); };
      speechSynthesis.speak(u);
    });
  }
  function togglePause() {
    if (status === "speaking") { speechSynthesis.pause(); setStatus("paused"); }
    else if (status === "paused") { speechSynthesis.resume(); setStatus("speaking"); }
  }

  return (
    <Columns>
      <Section
        title="글"
        action={
          <div className="flex gap-tight">
            <Button size="sm" disabled={!ok || !text.trim()} onClick={speak}><Play />읽기</Button>
            <Button size="sm" variant="outline" disabled={status === "idle"} onClick={togglePause}>{status === "paused" ? <Play /> : <Pause />}{status === "paused" ? "이어 읽기" : "멈춤"}</Button>
            <Button size="sm" variant="outline" disabled={status === "idle"} onClick={() => { speechSynthesis.cancel(); setStatus("idle"); }}><Square />정지</Button>
          </div>
        }
      >
        {!ok && <p className="text-sm text-warning">이 브라우저는 글 읽기를 지원하지 않아요.. 크롬·엣지·사파리에서 열어 주세요</p>}
        <Textarea aria-label="읽을 글" rows={10} maxLength={MAX_LENGTH} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="text-xs text-muted-foreground tabular-nums">
          {num(text.length)} / {num(MAX_LENGTH)}자{status !== "idle" && progress.total > 0 && ` · ${progress.at}/${progress.total} 문장`}
        </p>
      </Section>
      <Section title="목소리">
        <Segmented label="언어" value={settings.lang} options={LANGS} onChange={(lang) => save({ lang, voice: "" })} />
        <Pick aria-label="목소리" disabled={!list.length} value={voice?.voiceURI ?? NONE} onChange={(v) => save({ voice: v })}
          options={list.length ? list.map((v) => ({ value: v.voiceURI, label: `${v.name} (${v.lang})${v.localService ? "" : " · 온라인"}` })) : [{ value: NONE, label: "목소리가 없어요.." }]} />
        {([["rate", "속도", "×"], ["pitch", "음높이", ""]] as const).map(([key, label, unit]) => (
          <label key={key} className="flex max-w-md items-center gap-inline text-sm">
            <span className="w-12 shrink-0 text-muted-foreground">{label}</span>
            <Range size="sm" min={0.5} max={2} step={0.1} value={settings[key]} className="min-w-0 flex-1" onChange={(e) => save({ [key]: Number(e.target.value) })} />
            <span className="w-10 text-right font-mono tabular-nums">{dec(settings[key], 1, 1)}{unit}</span>
          </label>
        ))}
      </Section>
    </Columns>
  );
}
