import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { WordChainTool } from "./word-chain-tool";

export const metadata = toolMetadata("word-chain");

export default function Page() {
  return (
    <ToolPage slug="word-chain">
      <WordChainTool />
    </ToolPage>
  );
}
