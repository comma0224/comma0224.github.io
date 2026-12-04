import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LottoTool } from "./lotto-tool";

export const metadata = toolMetadata("lotto-generator");

export default function Page() {
  return (
    <ToolPage slug="lotto-generator">
      <LottoTool />
    </ToolPage>
  );
}
