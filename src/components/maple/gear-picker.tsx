import { GameIcon } from "@/components/maple/game-icon";
import { Button } from "@/components/ui/button";
import { GEAR_ITEMS, GEAR_PARTS, gearImage, type GearItem, type GearPart } from "@/lib/maple/gear";

const PRESSED = "aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text";

/**
 * 장비 고르기 — 종류(부위) 칩 줄 + 그 아래 그 부위 장비 그림(이름은 마우스를 올리면). 스타포스·추가옵션·큐브·주문서 계산기 공통
 * hide — 그 계산기에서 못 쓰는 부위(추옵 없는 반지 등), skip — 못 쓰는 장비 하나하나
 */
export function GearPicker({ part, item, hide = [], skip, onPart, onItem }: {
  part: GearPart;
  item: number | null;
  hide?: GearPart[];
  skip?: (item: GearItem) => boolean;
  onPart: (part: GearPart) => void;
  onItem: (item: GearItem) => void;
}) {
  const items = GEAR_ITEMS.filter((it) => it.part === part && !skip?.(it));
  return (
    <div className="flex flex-col gap-tight text-sm" role="group" aria-label="장비 종류">
      <span className="font-medium">종류</span>
      <div className="flex flex-col gap-inline">
        <div className="flex flex-wrap gap-tight">
          {GEAR_PARTS.filter((p) => !hide.includes(p)).map((p) => (
            <Button key={p} size="sm" variant="outline" aria-pressed={part === p} className={PRESSED} onClick={() => onPart(p)}>{p}</Button>
          ))}
        </div>
        {items.length > 0 && (
          <div className="flex flex-wrap gap-tight">
            {items.map((it) => (
              <Button key={it.id} size="icon-lg" variant="outline" aria-pressed={item === it.id} className={`size-12 ${PRESSED}`} title={`${it.name} (${it.level}제)`} aria-label={it.name} onClick={() => onItem(it)}>
                <GameIcon src={gearImage(it)} className="max-h-10 max-w-10" />
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
