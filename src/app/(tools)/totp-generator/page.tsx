import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TotpTool } from "./totp-tool";

export const metadata = toolMetadata("totp-generator");

export default function Page() {
  return (
    <ToolPage slug="totp-generator">
      <TotpTool />
    </ToolPage>
  );
}
