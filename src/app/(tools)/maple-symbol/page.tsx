import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SymbolCalc } from "./symbol-calc";

export const metadata = toolMetadata("maple-symbol");

export default function Page() {
  return (
    <ToolPage slug="maple-symbol">
      <SymbolCalc />
    </ToolPage>
  );
}
