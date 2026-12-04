import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { JsTool } from "./js-tool";

export const metadata = toolMetadata("js-minifier");

export default function Page() {
  return (
    <ToolPage slug="js-minifier">
      <JsTool />
    </ToolPage>
  );
}
