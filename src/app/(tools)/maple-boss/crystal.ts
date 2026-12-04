// 주간 결정석 배치 — 캐릭터마다 주간 보스 12마리, 월드 한 주 판매 90개(월간 검은 마법사 포함, 사용자 확인 10-13).
// 일간 보스 결정석은 세지 않는다. 고르는 법: 모든 (캐릭터, 보스) 를 1인당 가격 높은 순으로 보며 캐릭터 12개·전체 90개 안에서 담는다
// — 캐릭터별 상한(분할 매트로이드)에 전체 개수 상한을 더해도 매트로이드라 이 욕심 순서가 최적이다

import { BOSSES, type BossKind } from "@/lib/maple/bosses";

export const CHAR_LIMIT = 12;
export const WORLD_LIMIT = 90;

interface BossInfo {
  key: string; // "이름|난이도"
  name: string;
  difficulty: string;
  kind: BossKind;
  price: number;
}

export const BOSS_BY_KEY = new Map<string, BossInfo>(
  BOSSES.flatMap((b) => b.levels.map((l) => [`${b.name}|${l.difficulty}`, { key: `${b.name}|${l.difficulty}`, name: b.name, ...l }] as [string, BossInfo])),
);

interface CrystalPick {
  character: string;
  boss: BossInfo;
  party: number;
  value: number; // 1인당 가격
  sold: boolean; // 한도 안에 들어 판매
}

/**
 * characters: 캐릭터 → 도는 보스 열쇠, party: 캐릭터 → 보스 이름 → 파티 인원, monthly: 이번 주에 월간 보스를 잡는가
 */
export function arrange(characters: [string, string[]][], party: Record<string, Record<string, number>>, monthly: boolean) {
  const all: CrystalPick[] = [];
  for (const [c, keys] of characters) {
    for (const key of keys) {
      const boss = BOSS_BY_KEY.get(key);
      if (!boss || boss.kind === "daily" || (boss.kind === "monthly" && !monthly)) continue;
      const n = Math.max(1, party[c]?.[boss.name] ?? 1);
      all.push({ character: c, boss, party: n, value: Math.floor(boss.price / n), sold: false });
    }
  }
  all.sort((a, b) => b.value - a.value);
  const perChar = new Map<string, number>();
  let total = 0;
  for (const p of all) {
    const used = perChar.get(p.character) ?? 0;
    // 월간 보스는 캐릭터 12마리에 들지 않고 월드 90개에만 든다
    const charFull = p.boss.kind === "weekly" && used >= CHAR_LIMIT;
    if (!charFull && total < WORLD_LIMIT) {
      p.sold = true;
      total++;
      if (p.boss.kind === "weekly") perChar.set(p.character, used + 1);
    }
  }
  const income = all.filter((p) => p.sold).reduce((s, p) => s + p.value, 0);
  return { picks: all, sold: total, income };
}
