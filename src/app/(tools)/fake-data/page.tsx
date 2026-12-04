import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FakeTool } from "./fake-tool";

export const metadata = toolMetadata("fake-data");

export default function Page() {
  return (
    <ToolPage slug="fake-data">
      <FakeTool />
    </ToolPage>
  );
}
