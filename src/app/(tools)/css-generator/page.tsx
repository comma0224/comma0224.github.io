import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CssTool } from "./css-tool";

export const metadata = toolMetadata("css-generator");

export default function Page() {
  return (
    <ToolPage slug="css-generator">
      <CssTool />
    </ToolPage>
  );
}
