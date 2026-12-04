import { LiberationCalc } from "@/components/maple/liberation-calc";
import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DESTINY } from "@/lib/maple/liberation";

export const metadata = toolMetadata("maple-destiny");

export default function Page() {
  return (
    <ToolPage slug="maple-destiny">
      <LiberationCalc config={DESTINY} />
    </ToolPage>
  );
}
