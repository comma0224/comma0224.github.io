"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { compose, toJamo } from "@/lib/hangul";
import { localValue, readFields } from "@/lib/local-value";
import { randomIndex } from "@/lib/random";
import { cn } from "@/lib/utils";
import { grade, type Mark } from "./grade";
import { WORDS } from "./words";
import { WORDS_EN } from "./words-en";

type Lang = "ko" | "en";
const LANGS = [{ value: "ko", label: "한글" }, { value: "en", label: "English" }] as const;
// 한글은 두벌식 자모 6개, 영어는 알파벳 5개
const LENGTH: Record<Lang, number> = { ko: 6, en: 5 };
const LIST: Record<Lang, string[]> = { ko: WORDS, en: WORDS_EN };
const TRIES = 6;
const NO_STATS = { played: 0, wins: 0, streak: 0 };
const statsStore = { ko: localValue("word-guess:stats", NO_STATS, readFields(NO_STATS)), en: localValue("word-guess:stats-en", NO_STATS, readFields(NO_STATS)) };
const pickWord = (lang: Lang, not?: string | null) => {
  let w = not ?? null;
  while (w === not) w = LIST[lang][randomIndex(LIST[lang].length)];
  return w!;
};

// 두벌식 자판 (실제 키보드 위치 → 자모, Shift 는 된소리·ㅒㅖ)
const KEY_CODES: Record<string, [string, string?]> = {
  KeyQ: ["ㅂ", "ㅃ"], KeyW: ["ㅈ", "ㅉ"], KeyE: ["ㄷ", "ㄸ"], KeyR: ["ㄱ", "ㄲ"], KeyT: ["ㅅ", "ㅆ"], KeyY: ["ㅛ"], KeyU: ["ㅕ"], KeyI: ["ㅑ"], KeyO: ["ㅐ", "ㅒ"], KeyP: ["ㅔ", "ㅖ"],
  KeyA: ["ㅁ"], KeyS: ["ㄴ"], KeyD: ["ㅇ"], KeyF: ["ㄹ"], KeyG: ["ㅎ"], KeyH: ["ㅗ"], KeyJ: ["ㅓ"], KeyK: ["ㅏ"], KeyL: ["ㅣ"],
  KeyZ: ["ㅋ"], KeyX: ["ㅌ"], KeyC: ["ㅊ"], KeyV: ["ㅍ"], KeyB: ["ㅠ"], KeyN: ["ㅜ"], KeyM: ["ㅡ"],
};
const KEY_ROWS: Record<Lang, string[]> = { ko: ["ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ", "ㅁㄴㅇㄹㅎㅗㅓㅏㅣ", "ㅋㅌㅊㅍㅠㅜㅡ", "ㅃㅉㄸㄲㅆㅒㅖ"], en: ["qwertyuiop", "asdfghjkl", "zxcvbnm"] };
// 맞음 초록·자리만 다름 노랑·없음 회색 (토큰 색, 글자는 바탕색이라 밝고 어두운 화면 모두 읽힌다)
const markClass: Record<Mark, string> = {
  correct: "border-chart-3 bg-chart-3 text-background",
  present: "border-warning bg-warning text-background",
  absent: "border-muted-foreground bg-muted-foreground text-background",
};
const RANK: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };
const KEY = "flex h-11 min-w-0 cursor-pointer items-center justify-center rounded-md border font-semibold transition-colors";

export function WordGuessTool() {
  const [lang, setLang] = useState<Lang>("ko");
  const [answer, setAnswer] = useState<string | null>(null);
  const [guesses, setGuesses] = useState<string[][]>([]);
  const [current, setCurrent] = useState<string[]>([]);
  const store = statsStore[lang];
  const stats = store.use();
  const length = LENGTH[lang];

  const target = answer ? (lang === "ko" ? toJamo(answer) : [...answer]) : [];
  const marks = guesses.map((g) => grade(g, target));
  const won = marks.some((m) => m.every((x) => x === "correct"));
  const over = won || guesses.length >= TRIES;

  // 정답 고르기는 브라우저에서만
  useEffect(() => {
    const id = setTimeout(() => setAnswer((a) => a ?? pickWord("ko")));
    return () => clearTimeout(id);
  }, []);

  // 자판 색 — 가장 좋은 결과
  const keyMarks: Record<string, Mark> = {};
  guesses.forEach((g, r) => g.forEach((j, i) => {
    if (!keyMarks[j] || RANK[marks[r][i]] > RANK[keyMarks[j]]) keyMarks[j] = marks[r][i];
  }));

  function submit() {
    if (over || !answer) return;
    if (current.length < length) return toast(lang === "ko" ? `자모 ${length}개를 채워 주세요` : `글자 ${length}개를 채워 주세요`, "warning");
    if (lang === "ko" && compose(current) === null) return toast("글자로 묶이지 않는 자모예요..", "warning");
    const next = [...guesses, current];
    const win = current.join("") === target.join("");
    setGuesses(next);
    setCurrent([]);
    if (win || next.length >= TRIES) store.set({ played: stats.played + 1, wins: stats.wins + (win ? 1 : 0), streak: win ? stats.streak + 1 : 0 });
  }

  function press(key: string) {
    if (over) return;
    if (key === "Enter") return submit();
    if (key === "Backspace") return setCurrent((c) => c.slice(0, -1));
    setCurrent((c) => (c.length < length ? [...c, key] : c));
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
    if (e.key === "Enter" || e.key === "Backspace") {
      e.preventDefault(); // 버튼에 포커스가 있을 때 Enter 가 버튼도 누르지 않게
      return press(e.key);
    }
    if (lang === "en") {
      if (!/^Key[A-Z]$/.test(e.code)) return;
      e.preventDefault();
      return press(e.code.slice(3).toLowerCase());
    }
    const k = KEY_CODES[e.code];
    if (!k) return;
    e.preventDefault();
    press((e.shiftKey && k[1]) || k[0]);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  function restart(l = lang) {
    setLang(l);
    setAnswer(pickWord(l, l === lang ? answer : null));
    setGuesses([]);
    setCurrent([]);
  }

  const rows = Array.from({ length: TRIES }, (_, r) => (r < guesses.length ? guesses[r] : r === guesses.length ? current : []));

  return (
    <Columns>
      <Section title="게임" action={<Button size="sm" variant={over ? "default" : "ghost"} onClick={() => restart()}>새 게임</Button>}>
        <Segmented label="언어" options={LANGS} value={lang} onChange={(l) => l !== lang && restart(l)} />
        <div className="mx-auto flex w-full max-w-sm flex-col gap-tight" aria-label="입력한 낱말">
          {rows.map((row, r) => (
            <div key={r} className="flex items-center gap-tight">
              <div className={cn("grid flex-1 gap-tight", length === 6 ? "grid-cols-6" : "grid-cols-5")}>
                {Array.from({ length }, (_, i) => (
                  <span key={i} className={cn("flex aspect-square items-center justify-center rounded-md border text-xl font-semibold uppercase", r < guesses.length ? markClass[marks[r][i]] : row[i] && "border-muted-foreground")}>
                    {row[i] ?? ""}
                  </span>
                ))}
              </div>
              <span className="w-12 shrink-0 text-sm text-muted-foreground">{lang === "ko" && row.length === length ? compose(row) ?? "" : ""}</span>
            </div>
          ))}
        </div>
        {over && answer && (
          <Notice variant={won ? "info" : "warning"}>
            {won ? `맞혔어요! ${guesses.length}번 만에 찾았어요.` : "아쉬워요.."} 정답은 <strong className="uppercase">{answer}</strong>{lang === "ko" && ` (${target.join(" ")})`}
          </Notice>
        )}
      </Section>

      <Section title="자판">
        <div className="flex flex-col gap-tight" aria-label="자판">
          {KEY_ROWS[lang].map((row, r) => (
            <div key={r} className="flex justify-center gap-tight">
              {r === 2 && <button type="button" onClick={() => press("Enter")} className={cn(KEY, "max-w-16 flex-[1.5] bg-muted text-xs hover:bg-accent")}>입력</button>}
              {[...row].map((j) => (
                <button key={j} type="button" onClick={() => press(j)} className={cn(KEY, "max-w-10 flex-1 text-base uppercase", keyMarks[j] ? markClass[keyMarks[j]] : "hover:bg-muted")}>{j}</button>
              ))}
              {r === 2 && <button type="button" aria-label="지우기" onClick={() => press("Backspace")} className={cn(KEY, "max-w-16 flex-[1.5] bg-muted text-xs hover:bg-accent")}>⌫</button>}
            </div>
          ))}
        </div>
        {stats.played > 0 && <p className="text-center text-xs text-muted-foreground">{stats.played}판 · {stats.wins}승 ({Math.round((stats.wins / stats.played) * 100)}%) · 연속 {stats.streak}승</p>}
      </Section>
    </Columns>
  );
}
