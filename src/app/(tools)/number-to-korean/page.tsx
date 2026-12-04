import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { KoreanTool } from "./korean-tool";

export const metadata = toolMetadata("number-to-korean");

export default function Page() {
  return (
    <ToolPage slug="number-to-korean">
      <KoreanTool />
    </ToolPage>
  );
}
