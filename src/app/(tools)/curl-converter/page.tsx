import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CurlTool } from "./curl-tool";

export const metadata = toolMetadata("curl-converter");

export default function Page() {
  return (
    <ToolPage slug="curl-converter">
      <CurlTool />
    </ToolPage>
  );
}
