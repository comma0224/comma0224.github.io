// 세계 인구 — 세계은행 Open Data API (CC BY 4.0) 를 브라우저에서 바로 받음. 가장 최근 해(연중 7월 1일 기준) 값
const API = "https://api.worldbank.org/v2";

interface Country {
  iso2: string;
  name: string;
  population: number;
}

export interface PopulationData {
  year: number;
  world: number;
  growth: number; // 세계 연 증가율(%)
  countries: Country[];
}

async function json(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error("worldbank");
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[1])) throw new Error("worldbank");
  return data[1] as Record<string, unknown>[];
}

// 브라우저에서 받는다
export async function fetchPopulation(init?: RequestInit): Promise<PopulationData> {
  const [values, meta, growth] = await Promise.all([
    json(`${API}/country/all/indicator/SP.POP.TOTL?format=json&mrnev=1&per_page=400`, init),
    json(`${API}/country?format=json&per_page=400`, init),
    json(`${API}/country/WLD/indicator/SP.POP.GROW?format=json&mrnev=1`, init),
  ]);
  // 지역 묶음(Aggregates)은 빼고 나라만
  // 나라 목록의 id 는 3글자(KOR), 인구 값의 country.id 는 2글자(KR) — iso2Code 로 맞춤
  const realCountries = new Set(meta.filter((c) => (c.region as { value: string }).value !== "Aggregates").map((c) => c.iso2Code as string));
  const names = new Intl.DisplayNames(["ko"], { type: "region" });
  const korean = (iso2: string, fallback: string) => {
    try {
      return names.of(iso2) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const world = values.find((v) => v.countryiso3code === "WLD");
  const countries = values
    .filter((v) => realCountries.has((v.country as { id: string }).id) && typeof v.value === "number")
    .map((v) => {
      const c = v.country as { id: string; value: string };
      return { iso2: c.id, name: korean(c.id, c.value), population: v.value as number };
    })
    .sort((a, b) => b.population - a.population);
  return {
    year: Number(world?.date ?? 0),
    world: Number(world?.value ?? 0),
    growth: Number(growth[0]?.value ?? 0.9),
    countries,
  };
}

// 연중(7월 1일) 값에서 증가율로 지금 인구 어림
export function estimateNow(base: number, year: number, growthPercent: number, now: number) {
  const years = (now - Date.UTC(year, 6, 1)) / (365.2425 * 86_400_000);
  return base * (1 + growthPercent / 100) ** years;
}

