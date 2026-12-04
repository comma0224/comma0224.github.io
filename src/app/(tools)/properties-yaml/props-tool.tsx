"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { propertiesToYaml, yamlToProperties } from "./convert";

type Mode = "toYaml" | "toProperties";
const MODES = [{ value: "toYaml", label: "→ YAML" }, { value: "toProperties", label: "→ properties" }] as const;

export function PropsTool() {
  const [mode, setMode] = useState<Mode>("toYaml");
  const [input, setInput] = useState("");
  const result = runConvert(input, mode === "toYaml" ? propertiesToYaml : yamlToProperties);

  return (
    <TextConverter
      head={<Segmented label="방향" options={MODES} value={mode} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder={mode === "toYaml" ? "server.port=8080\nspring.datasource.url=jdbc:mariadb://localhost:3306/comma" : "server:\n  port: 8080"}
      onSwap={() => {
        setInput(result.output);
        setMode(mode === "toYaml" ? "toProperties" : "toYaml");
      }}
    />
  );
}
