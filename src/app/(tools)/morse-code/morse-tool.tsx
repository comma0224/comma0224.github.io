"use client";

import { Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { TextConverter } from "@/components/kit/text-converter";
import { Button } from "@/components/ui/button";
import { type Alphabet, decode, encode, toTimeline } from "./morse";

const MODES = [{ value: "encode", label: "글자 → 모스" }, { value: "decode", label: "모스 → 글자" }] as const;
type Mode = (typeof MODES)[number]["value"];
const ALPHABETS = [{ value: "latin", label: "영문으로" }, { value: "korean", label: "한글로" }] as const;
const UNIT = 0.08; // 점 하나(초) — 약 15 WPM
const TONE = 600;

export function MorseTool() {
  const [mode, setMode] = useState<Mode>("encode");
  const [alphabet, setAlphabet] = useState<Alphabet>("latin");
  const [input, setInput] = useState("");
  const [playing, setPlaying] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  const r = mode === "encode" ? encode(input) : decode(input, alphabet);
  const result = { output: r.output, error: r.unknown.length ? `바꿀 수 없는 ${mode === "encode" ? "글자" : "부호"}는 뺐어요: ${r.unknown.slice(0, 10).join(" ")}` : undefined };
  const morse = mode === "encode" ? r.output : input.replace(/[·•∙]/g, ".").replace(/[–—_−]/g, "-").replace(/[^.\- /]/g, "").trim();

  function stop() {
    void audio.current?.close();
    audio.current = null;
    setPlaying(false);
  }
  useEffect(() => () => void audio.current?.close(), []);

  function play() {
    stop();
    const ctx = new AudioContext();
    audio.current = ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = TONE;
    gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination);
    let t = ctx.currentTime + 0.05;
    for (const [on, units] of toTimeline(morse)) {
      if (on) {
        gain.gain.setTargetAtTime(0.3, t, 0.004);
        gain.gain.setTargetAtTime(0, t + units * UNIT, 0.004);
      }
      t += units * UNIT;
    }
    osc.start();
    osc.stop(t + 0.1);
    osc.onended = () => { if (audio.current === ctx) stop(); };
    setPlaying(true);
  }

  return (
    <TextConverter
      head={<Segmented label="방향" value={mode} options={MODES} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={mode === "encode" ? "SOS" : "... --- ..."}
      onSwap={() => {
        setInput(r.output);
        // 한글을 모스로 바꿨으면 되돌릴 때도 한글로 읽는다
        if (mode === "encode") setAlphabet(/[가-힣ㄱ-ㅣ]/.test(input) ? "korean" : "latin");
        setMode(mode === "encode" ? "decode" : "encode");
      }}
      options={
        <>
          {mode === "decode" && <Segmented label="읽기" value={alphabet} options={ALPHABETS} onChange={setAlphabet} />}
          <Button size="sm" variant={playing ? "outline" : "default"} disabled={!/[.-]/.test(morse)} onClick={playing ? stop : play}>
            {playing ? <Square /> : <Volume2 />}
            {playing ? "멈추기" : "소리 듣기"}
          </Button>
        </>
      }
    />
  );
}
