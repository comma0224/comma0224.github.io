import { LiberationCalc } from "@/components/maple/liberation-calc";
import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { GENESIS } from "@/lib/maple/liberation";

export const metadata = toolMetadata("maple-genesis");

export default function Page() {
  return (
    <ToolPage slug="maple-genesis">
      <LiberationCalc config={GENESIS} />
    </ToolPage>
  );
}
