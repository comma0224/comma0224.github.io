"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { htmlToJsx } from "./jsx";

const PLACEHOLDER = `<div class="card" style="margin-top: 8px; font-size: 14px">
  <label for="email">이메일</label>
  <input id="email" type="email" value="a@b.c" disabled>
  <!-- 설명 -->
</div>`;

export function JsxTool() {
  const [input, setInput] = useState("");
  const [component, setComponent] = useState(false);
  return (
    <TextConverter
      input={input}
      onInput={setInput}
      result={runConvert(input, (text) => htmlToJsx(text, component))}
      placeholder={PLACEHOLDER}
      options={<Check checked={component} onChange={setComponent}>컴포넌트로 감싸기</Check>}
    />
  );
}
