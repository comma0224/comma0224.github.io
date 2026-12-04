export interface Meta {
  title: string;
  description: string;
  url: string;
  image: string;
  siteName: string;
  card: "summary_large_image" | "summary";
}

/** 검색 결과에 다 보이는 대략적인 길이 */
export const LIMITS = { title: 60, description: 160 };

const esc = (s: string) => s.trim().replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function build(m: Meta) {
  const head: string[] = [];
  const og = ['<meta property="og:type" content="website">'];
  const tw = [`<meta name="twitter:card" content="${m.card}">`];
  const t = m.title.trim() && esc(m.title);
  const d = m.description.trim() && esc(m.description);
  const u = m.url.trim() && esc(m.url);
  const i = m.image.trim() && esc(m.image);
  const s = m.siteName.trim() && esc(m.siteName);
  if (t) { head.push(`<title>${t}</title>`); og.push(`<meta property="og:title" content="${t}">`); tw.push(`<meta name="twitter:title" content="${t}">`); }
  if (d) { head.push(`<meta name="description" content="${d}">`); og.push(`<meta property="og:description" content="${d}">`); tw.push(`<meta name="twitter:description" content="${d}">`); }
  if (u) { head.push(`<link rel="canonical" href="${u}">`); og.push(`<meta property="og:url" content="${u}">`); }
  if (i) { og.push(`<meta property="og:image" content="${i}">`); tw.push(`<meta name="twitter:image" content="${i}">`); }
  if (s) og.push(`<meta property="og:site_name" content="${s}">`);
  return [head, og, tw].filter((g) => g.length).map((g) => g.join("\n")).join("\n\n");
}
