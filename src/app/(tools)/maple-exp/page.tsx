import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ExpCalc } from "./exp-calc";

export const metadata = toolMetadata("maple-exp");

export default function Page() {
  return (
    <ToolPage slug="maple-exp">
      <ExpCalc />
    </ToolPage>
  );
}
