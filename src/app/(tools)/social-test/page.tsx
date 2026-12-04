import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SocialTool } from "./social-tool";

export const metadata = toolMetadata("social-test");

export default function Page() {
  return (
    <ToolPage slug="social-test">
      <SocialTool />
    </ToolPage>
  );
}
