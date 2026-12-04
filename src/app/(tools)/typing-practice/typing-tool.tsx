"use client";

import { useEffect, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { isObject, localValue } from "@/lib/local-value";
import { STAGES } from "./keyboard";
import { KeyDrill } from "./key-drill";
import { LineDrill } from "./line-drill";
import { formatSpeed, LANGS, type Lang, type Mode, MODES } from "./typing";

// 기록 — 최고 타수(방식-언어)와 통과한 자리 연습 단계, 이 브라우저에
interface Records { bests: Record<string, number>; passed: Record<Lang, number[]> }
const EMPTY: Records = { bests: {}, passed: { ko: [], en: [] } };
const nums = (v: unknown) => (Array.isArray(v) && v.every((n) => typeof n === "number") ? (v as number[]) : []);
const store = localValue<Records>("typing-practice:records", EMPTY, (v) => {
  if (!isObject(v) || !isObject(v.bests) || !isObject(v.passed)) return undefined;
  const bests = Object.fromEntries(Object.entries(v.bests).filter(([, n]) => typeof n === "number")) as Record<string, number>;
  return { bests, passed: { ko: nums(v.passed.ko), en: nums(v.passed.en) } };
});
const RECORD_MODES = MODES.filter((m) => m.key !== "keys");
const LANG_OPTIONS = LANGS.map((l) => ({ value: l.key, label: l.label }));
const MODE_OPTIONS = MODES.map((m) => ({ value: m.key, label: m.label }));

export function TypingTool() {
  const [lang, setLang] = useState<Lang>("ko");
  const [mode, setMode] = useState<Mode>("keys");
  const [custom, setCustom] = useState<{ labels: string[]; id: number } | null>(null);
  const [touch, setTouch] = useState(false);
  const records = store.use();

  // 터치가 주 입력인 기기(휴대폰·태블릿)는 자리 연습(물리 글쇠 확인) 대신 낱말 연습부터
  useEffect(() => {
    const id = setTimeout(() => {
      if (!matchMedia("(hover: none) and (pointer: coarse)").matches) return;
      setTouch(true);
      setMode("words");
    });
    return () => clearTimeout(id);
  }, []);

  const record = (m: Mode, speed: number) => store.set({ ...records, bests: { ...records.bests, [`${m}-${lang}`]: speed } });
  function pass(stage: number) {
    if (records.passed[lang].includes(stage)) return;
    store.set({ ...records, passed: { ...records.passed, [lang]: [...records.passed[lang], stage].sort((a, b) => a - b) } });
  }
  function missDrill(labels: string[]) {
    setCustom({ labels, id: (custom?.id ?? 0) + 1 });
    setMode("keys");
  }

  return (
    <Section title="연습" action={<Segmented label="언어" options={LANG_OPTIONS} value={lang} onChange={(l) => { setLang(l); setCustom(null); }} />}>
      <Segmented label="방식" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      {mode === "keys" && touch && <span className="text-xs text-muted-foreground">키보드가 필요해요..</span>}
      {mode === "keys" ? (
        <KeyDrill key={`keys-${lang}-${custom?.id ?? 0}`} lang={lang} custom={custom?.labels ?? null} passed={records.passed[lang]} onPass={pass} onMissDrill={missDrill} />
      ) : (
        <LineDrill key={`${mode}-${lang}`} kind={mode} lang={lang} best={records.bests[`${mode}-${lang}`] ?? null} onRecord={(speed) => record(mode, speed)} onMissDrill={missDrill} />
      )}
      <InfoList
        items={[
          [`자리 연습 통과 (${LANGS.find((l) => l.key === lang)!.label})`, `${records.passed[lang].length} / ${STAGES.length}단계`],
          ...RECORD_MODES.map((m): [string, string] => {
            const v = records.bests[`${m.key}-${lang}`];
            return [`최고 타수 · ${m.label}`, v === undefined ? "-" : formatSpeed(v)];
          }),
        ]}
      />
    </Section>
  );
}
