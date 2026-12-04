import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CipherTool } from "./cipher-tool";

export const metadata = toolMetadata("cipher-text");

export default function Page() {
  return (
    <ToolPage slug="cipher-text">
      <CipherTool />
    </ToolPage>
  );
}
