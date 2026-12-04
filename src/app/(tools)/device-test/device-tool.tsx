"use client";

import { useState } from "react";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { CameraTest } from "./camera-test";
import { MicTest } from "./mic-test";
import { ScreenInfo } from "./screen-info";

type Tab = "screen" | "mic" | "camera";
const TABS = [{ value: "screen", label: "화면" }, { value: "mic", label: "마이크" }, { value: "camera", label: "웹캠" }] as const;

export function DeviceTool() {
  const [tab, setTab] = useState<Tab>("screen");
  return (
    <Section title={TABS.find((t) => t.value === tab)!.label} action={<Segmented label="장치" options={TABS} value={tab} onChange={setTab} />}>
      {tab === "screen" ? <ScreenInfo /> : tab === "mic" ? <MicTest /> : <CameraTest />}
    </Section>
  );
}
