import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { UrlTool } from "./url-tool";

export const metadata = toolMetadata("url-converter");

export default function Page() {
  return (
    <ToolPage slug="url-converter">
      <UrlTool />
    </ToolPage>
  );
}
