import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ZodiacTool } from "./zodiac-tool";

export const metadata = toolMetadata("zodiac");

export default function Page() {
  return (
    <ToolPage slug="zodiac">
      <ZodiacTool />
    </ToolPage>
  );
}
