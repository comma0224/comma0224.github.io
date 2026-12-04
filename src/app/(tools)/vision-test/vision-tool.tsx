import { Columns } from "@/components/kit/columns";
import { Acuity } from "./acuity";
import { ColorVision } from "./color-vision";

export function VisionTool() {
  return (
    <Columns>
      <Acuity />
      <ColorVision />
    </Columns>
  );
}
