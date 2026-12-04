import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { Big5Tool } from "./big5-tool";

export const metadata = toolMetadata("big5-test");

export default function Page() {
  return (
    <ToolPage slug="big5-test">
      <Big5Tool />
    </ToolPage>
  );
}
