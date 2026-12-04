"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { InfoList } from "@/components/kit/info-list";
import { StatTile } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { EmptyState, LoadError, Spinner } from "@/components/status";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";
import { useNow } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { estimateNow, fetchPopulation, type PopulationData } from "./population";

const people = (n: number) => num(Math.round(n));

// 0.25초마다 바뀌는 어림 인구 — 이 칸만 다시 그린다(화면 전체면 나라 표 200여 줄도 같이 다시 그려짐)
function LiveWorld({ data }: { data: PopulationData }) {
  const now = useNow(250);
  const live = now ? estimateNow(data.world, data.year, data.growth, now) : null;
  const perSecond = (data.world * data.growth) / 100 / (365.2425 * 86_400);
  return (
    <StatTile label="어림한 지금 인구" sub={`1초에 약 ${perSecond.toFixed(1)}명 · 연 ${data.growth.toFixed(2)}%`}>
      <span className="font-mono tabular-nums">{live ? `${people(live)}명` : "-"}</span>
    </StatTile>
  );
}

export function PopulationTool() {
  const [data, setData] = useState<PopulationData | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("KR");

  const load = () => {
    setError(false);
    fetchPopulation()
      .then(setData)
      .catch(() => setError(true));
  };

  useEffect(() => {
    let stale = false;
    fetchPopulation()
      .then((d) => !stale && setData(d))
      .catch(() => !stale && setError(true));
    return () => {
      stale = true;
    };
  }, []);

  const country = data?.countries.find((c) => c.iso2 === selected);
  const rank = data && country ? data.countries.indexOf(country) + 1 : 0;
  const q = query.trim();
  const rows = data ? data.countries.map((c, i) => ({ ...c, rank: i + 1 })).filter((c) => !q || c.name.includes(q) || c.iso2.toLowerCase() === q.toLowerCase()) : [];

  return (
    <Columns>
      <Section title="세계 인구">
        {data ? (
          <>
            <LiveWorld data={data} />
            {country && (
              <InfoList
                items={[
                  [`${country.name} (${data.year})`, `${people(country.population)}명`],
                  ["세계 순위", `${rank}위 / ${data.countries.length}개 나라`],
                  ["세계 인구 중", `${((country.population / data.world) * 100).toFixed(2)}%`],
                  [`세계 (${data.year})`, `${people(data.world)}명`],
                ]}
              />
            )}
          </>
        ) : error ? (
          <LoadError error="인구 자료를 받지 못했어요.." onRetry={load} />
        ) : (
          <div className="flex justify-center py-section"><Spinner /></div>
        )}
      </Section>

      <Section title="나라별 인구">
        <Input aria-label="나라 찾기" placeholder="나라 이름" value={query} onChange={(e) => setQuery(e.target.value)} />
        {data && (rows.length ? (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <tbody>
                {rows.map((c) => (
                  <tr key={c.iso2} onClick={() => setSelected(c.iso2)} className={cn("cursor-pointer border-b last:border-0 hover:bg-accent", c.iso2 === selected && "bg-primary-soft text-primary-text")}>
                    <td className="w-12 px-inline py-tight font-mono text-muted-foreground tabular-nums">{c.rank}</td>
                    <td className="px-inline py-tight">{c.name}</td>
                    <td className="px-inline py-tight text-right font-mono tabular-nums">{people(c.population)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState found />)}
      </Section>
    </Columns>
  );
}
