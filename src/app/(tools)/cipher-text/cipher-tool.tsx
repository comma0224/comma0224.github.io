"use client";

import { useEffect, useState } from "react";
import { IntInput } from "@/components/kit/int-input";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { type ConvertResult, runConvert, TextConverter } from "@/components/kit/text-converter";
import { Input } from "@/components/ui/input";
import { aesDecrypt, aesEncrypt, atbash, caesar, fromBinary, toBinary, vigenere } from "./cipher";

const MODES = [
  { value: "caesar", label: "시저" }, { value: "rot13", label: "ROT13" }, { value: "atbash", label: "아트배시" },
  { value: "vigenere", label: "비즈네르" }, { value: "binary", label: "2진수" }, { value: "aes", label: "AES" },
] as const;
type Mode = (typeof MODES)[number]["value"];
// ROT13·아트배시는 한 번 더 하면 원래대로라 방향이 없다
const DIRECTED: Mode[] = ["caesar", "vigenere", "binary", "aes"];
const DIRS = [{ value: "enc", label: "암호화" }, { value: "dec", label: "복호화" }] as const;

export function CipherTool() {
  const [mode, setMode] = useState<Mode>("caesar");
  const [decode, setDecode] = useState(false);
  const [shift, setShift] = useState(3);
  const [key, setKey] = useState("KEY");
  const [input, setInput] = useState("");
  const [password, setPassword] = useState("");
  const [aes, setAes] = useState<{ key: string; result: ConvertResult }>({ key: "", result: { output: "" } });

  // AES 는 비동기 — 입력·비밀번호·방향이 같을 때의 결과만 쓴다. 키 만들기(PBKDF2 20만 번)가 무거워 입력이 멈추면 한 번
  const aesKey = mode === "aes" && input ? JSON.stringify([input, password, decode]) : "";
  useEffect(() => {
    if (!aesKey) return;
    let alive = true;
    const timer = setTimeout(() => {
      (decode ? aesDecrypt : aesEncrypt)(input, password).then(
        (output) => alive && setAes({ key: aesKey, result: { output } }),
        (e: unknown) => alive && setAes({ key: aesKey, result: { output: "", error: e instanceof Error ? e.message : "바꾸지 못했어요.." } }),
      );
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [aesKey, decode, input, password]);

  const classic = runConvert(mode === "aes" ? "" : input, (t) => {
    if (mode === "caesar") return caesar(t, decode ? -shift : shift);
    if (mode === "rot13") return caesar(t, 13);
    if (mode === "atbash") return atbash(t);
    if (mode === "vigenere") return vigenere(t, key, decode);
    return decode ? fromBinary(t) : toBinary(t);
  });
  const result = mode !== "aes" ? classic : aes.key === aesKey ? aes.result : { output: "" };
  const directed = DIRECTED.includes(mode);

  return (
    <TextConverter
      head={<Pick aria-label="방식" value={mode} options={MODES} onChange={setMode} className="w-32" />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={decode && mode === "binary" ? "01001000 01101001" : "Hello World"}
      onSwap={() => { setInput(result.output); if (directed) setDecode(!decode); }}
      options={
        <>
          {directed && <Segmented label="방향" value={decode ? "dec" : "enc"} options={DIRS} onChange={(v) => setDecode(v === "dec")} />}
          {mode === "caesar" && <label className="flex items-center gap-tight text-sm"><span className="text-muted-foreground">미는 칸</span><span className="w-20"><IntInput value={shift} onChange={setShift} min={1} max={25} /></span></label>}
          {mode === "vigenere" && <label className="flex items-center gap-tight text-sm"><span className="text-muted-foreground">키</span><Input className="h-8 w-32 font-mono" value={key} onChange={(e) => setKey(e.target.value)} /></label>}
          {mode === "aes" && <label className="flex items-center gap-tight text-sm"><span className="text-muted-foreground">비밀번호</span><Input type="password" autoComplete="off" className="h-8 w-40" value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
        </>
      }
    />
  );
}
