import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DataTool } from "./data-tool";

export const metadata = toolMetadata("data-converter");

export default function Page() {
  return (
    <ToolPage slug="data-converter">
      <DataTool />
    </ToolPage>
  );
}
