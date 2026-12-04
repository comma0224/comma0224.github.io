import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { WordGuessTool } from "./word-guess-tool";

export const metadata = toolMetadata("word-guess");

export default function Page() {
  return (
    <ToolPage slug="word-guess">
      <WordGuessTool />
    </ToolPage>
  );
}
