"use client";

import { localValue, useNow } from "@/lib/local-value";
import { useEffect, useState } from "react";
import { canContinue, type Dictionary, type Level, loadDictionary, pickWord, startsFor } from "./chain";
import { Columns } from "@/components/kit/columns";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { randomIndex } from "@/lib/random";


const TURN_MS = 20_000;
const bestStore = localValue("word-chain:best", 0, (v) => (typeof v === "number" ? v : undefined));
const LEVELS: { key: Level; label: string }[] = [
  { key: "easy", label: "쉬움" },
  { key: "hard", label: "어려움" },
];

type Turn = { by: "me" | "computer"; word: string };
type Game = { turns: Turn[]; used: Set<string>; deadline: number; result: "" | "win" | "lose"; reason: string };

export function WordChainTool() {
  const [dict, setDict] = useState<Dictionary | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [level, setLevel] = useState<Level>("easy");
  const [game, setGame] = useState<Game | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const best = bestStore.use();
  const now = useNow(200);

  const playing = !!game && !game.result;
  const myCount = game?.turns.filter((t) => t.by === "me").length ?? 0;
  const remain = playing && now ? Math.max(0, game.deadline - now) : 0;
  const last = game?.turns[game.turns.length - 1];

  function end(g: Game, result: "win" | "lose", reason: string) {
    const count = g.turns.filter((t) => t.by === "me").length;
    if (count > best) {
      bestStore.set(count);
    }
    setGame({ ...g, result, reason });
  }

  // 시간 초과
  useEffect(() => {
    if (!game || game.result || !now || now < game.deadline) return;
    const id = setTimeout(() => end(game, "lose", "시간이 다 됐어요.."));
    return () => clearTimeout(id);
  });

  async function start() {
    setError("");
    setInput("");
    try {
      const d = dict ?? (await loadDictionary());
      setDict(d);
      setLoadError(false);
      const firsts = [...d.common.values()].flat().filter((w) => w.length <= 3 && canContinue(d, w, new Set()));
      const word = firsts[randomIndex(firsts.length)];
      setGame({ turns: [{ by: "computer", word }], used: new Set([word]), deadline: Date.now() + TURN_MS, result: "", reason: "" });
    } catch {
      setLoadError(true);
    }
  }

  function submit() {
    if (!game || !dict || !last || game.result) return;
    const word = input.trim();
    const starts = startsFor(last.word);
    if (!/^[가-힣]{2,}$/.test(word)) return setError("두 글자 이상 한글 낱말을 적어 주세요");
    if (!starts.includes(word[0])) return setError(`'${starts.join("' 이나 '")}'(으)로 시작해야 해요..`);
    if (game.used.has(word)) return setError("이미 나온 낱말이에요..");
    if (!dict.all.has(word)) return setError("사전에 없는 낱말이에요..");
    setError("");
    setInput("");
    const used = new Set(game.used).add(word);
    const turns: Turn[] = [...game.turns, { by: "me", word }];
    const reply = pickWord(dict, word, used, level, randomIndex);
    if (!reply) return end({ ...game, turns, used }, "win", "컴퓨터가 이을 낱말을 못 찾았어요.");
    used.add(reply);
    const next: Game = { turns: [...turns, { by: "computer", word: reply }], used, deadline: Date.now() + TURN_MS, result: "", reason: "" };
    if (!canContinue(dict, reply, used)) return end(next, "lose", `"${reply}" 뒤로 이을 낱말이 없어요.. (한방 단어)`);
    setGame(next);
  }

  return (
      <Columns>
        <Section title="게임" action={
            <>
              {LEVELS.map(({ key, label }) => (
                <Button key={key} size="sm" variant="outline" aria-pressed={level === key} disabled={playing} onClick={() => setLevel(key)}>
                  {label}
                </Button>
              ))}
              {playing ? (
                <Button size="sm" variant="outline" onClick={() => end(game, "lose", "포기했어요.")}>포기</Button>
              ) : (
                <Button size="sm" onClick={start}>{game ? "다시" : "시작"}</Button>
              )}
            </>
          }
        >
          <StatTiles items={[["이어 간 수", myCount], ["최고 기록", best]]} />
          {loadError && <Notice variant="danger">낱말 목록을 받지 못했어요.. 새로고침해 주세요.</Notice>}
          {playing && last && (
            <>
              <div className="flex flex-col gap-tight">
                <span className="text-xs text-muted-foreground">
                  &apos;{startsFor(last.word).join("' 또는 '")}&apos;(으)로 시작하는 낱말 · {Math.ceil(remain / 1000)}초
                </span>
                <ProgressBar value={remain / TURN_MS} label="남은 시간" />
              </div>
              <Input
                autoFocus
                aria-label="낱말"
                autoComplete="off"
                value={input}
                placeholder="낱말을 적고 Enter"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
                }}
              />
              {error && <p className="text-xs text-danger">{error}</p>}
            </>
          )}
          {game?.result && <Notice variant={game.result === "win" ? "info" : "warning"}>{game.result === "win" ? "이겼어요! " : ""}{game.reason}</Notice>}
        </Section>

        <Section title="낱말">
          {game ? (
            <ol className="flex max-h-[420px] flex-col-reverse gap-inline overflow-y-auto">
              {game.turns.map((t, i) => (
                <li key={i} className={t.by === "me" ? "self-end" : "self-start"}>
                  <span className={`inline-flex items-center gap-inline rounded-md border px-group py-inline text-sm ${t.by === "me" ? "border-primary bg-primary-soft" : "border-line"}`}>
                    <span className="text-xs text-muted-foreground">{t.by === "me" ? "나" : "컴퓨터"}</span>
                    {t.word}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </Section>
      </Columns>
    
  );
}
