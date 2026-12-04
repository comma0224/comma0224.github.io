import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MetaTool } from "./meta-tool";

export const metadata = toolMetadata("meta-tag-generator");

export default function Page() {
  return (
    <ToolPage slug="meta-tag-generator">
      <MetaTool />
    </ToolPage>
  );
}
