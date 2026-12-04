import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { KeyboardTool } from "./keyboard-tool";

export const metadata = toolMetadata("keyboard-converter");

export default function Page() {
  return (
    <ToolPage slug="keyboard-converter">
      <KeyboardTool />
    </ToolPage>
  );
}
