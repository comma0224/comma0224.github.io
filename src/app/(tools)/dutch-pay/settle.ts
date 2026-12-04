// 더치페이 정산 — 1인당 금액을 단위로 올리고, 덜 낸 사람이 더 낸 사람에게 보내는 목록(많이 남은 쪽부터 맞춰 송금 횟수를 줄임)

export interface Transfer { from: string; to: string; amount: number }

export function settle(people: { name: string; paid: number }[], unit: number) {
  const total = people.reduce((s, p) => s + p.paid, 0);
  const share = Math.ceil(total / people.length / unit) * unit;
  const debts = people.map((p) => ({ name: p.name, left: share - p.paid })).filter((d) => d.left > 0).sort((a, b) => b.left - a.left);
  const credits = people.map((p) => ({ name: p.name, left: p.paid - share })).filter((c) => c.left > 0).sort((a, b) => b.left - a.left);
  // 올림으로 남는 돈은 가장 많이 낸 사람이 받는다
  const surplus = debts.reduce((s, d) => s + d.left, 0) - credits.reduce((s, c) => s + c.left, 0);
  if (credits[0]) credits[0].left += surplus;

  const transfers: Transfer[] = [];
  let c = 0;
  for (const d of debts) {
    while (d.left > 0 && c < credits.length) {
      const amount = Math.min(d.left, credits[c].left);
      transfers.push({ from: d.name, to: credits[c].name, amount });
      d.left -= amount;
      credits[c].left -= amount;
      if (credits[c].left === 0) c++;
    }
  }
  return { total, share, surplus: Math.max(0, surplus), transfers };
}
