import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GcdTool } from "./gcd-tool";

export const metadata = toolMetadata("gcd-lcm");

export default function Page() {
  return (
    <ToolPage slug="gcd-lcm">
      <GcdTool />
    </ToolPage>
  );
}
