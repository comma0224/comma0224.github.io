import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CertTool } from "./cert-tool";

export const metadata = toolMetadata("cert-decoder");

export default function Page() {
  return (
    <ToolPage slug="cert-decoder">
      <CertTool />
    </ToolPage>
  );
}
