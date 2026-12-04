import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CounterTool } from "./counter-tool";

export const metadata = toolMetadata("char-counter");

export default function Page() {
  return (
    <ToolPage slug="char-counter">
      <CounterTool />
    </ToolPage>
  );
}
