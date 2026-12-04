import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { QrTool } from "./qr-tool";

export const metadata = toolMetadata("qr-code");

export default function Page() {
  return (
    <ToolPage slug="qr-code">
      <QrTool />
    </ToolPage>
  );
}
