import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SavingsTool } from "./savings-tool";

export const metadata = toolMetadata("savings-calculator");

export default function Page() {
  return (
    <ToolPage slug="savings-calculator">
      <SavingsTool />
    </ToolPage>
  );
}
