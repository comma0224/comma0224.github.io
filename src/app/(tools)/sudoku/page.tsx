import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SudokuTool } from "./sudoku-tool";

export const metadata = toolMetadata("sudoku");

export default function Page() {
  return (
    <ToolPage slug="sudoku">
      <SudokuTool />
    </ToolPage>
  );
}
