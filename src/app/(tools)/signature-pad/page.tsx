import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SignatureTool } from "./signature-tool";

export const metadata = toolMetadata("signature-pad");

export default function Page() {
  return (
    <ToolPage slug="signature-pad">
      <SignatureTool />
    </ToolPage>
  );
}
