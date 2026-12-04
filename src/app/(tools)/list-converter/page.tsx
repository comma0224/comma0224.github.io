import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ListTool } from "./list-tool";

export const metadata = toolMetadata("list-converter");

export default function Page() {
  return (
    <ToolPage slug="list-converter">
      <ListTool />
    </ToolPage>
  );
}
