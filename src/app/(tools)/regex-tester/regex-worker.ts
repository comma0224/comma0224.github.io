// 정규식 실행 — 오래 걸리는 패턴(되짚기 폭주)이 화면을 멈추지 않게 Worker 에서. 오래 걸리면 화면이 Worker 를 끝낸다
// regexWorker 는 Worker 안에서 따로 돈다(lib/inline-worker) — 바깥 이름을 쓰지 않는다

export interface RegexRequest {
  id: number;
  pattern: string;
  flags: string;
  text: string;
  replacement: string;
}
export interface RegexMatch {
  index: number;
  text: string;
  groups: (string | undefined)[];
}
export type RegexResponse = { id: number; matches: RegexMatch[]; total: number; replaced: string } | { id: number; error: string };

export function regexWorker() {
  const MAX_MATCHES = 1000; // 표에 보낼 개수
  const MAX_COUNT = 100_000; // 세는 개수
  self.onmessage = (e: MessageEvent<RegexRequest>) => {
    const { id, pattern, flags, text, replacement } = e.data;
    let re: RegExp;
    try {
      re = new RegExp(pattern, flags);
    } catch (err) {
      const reason = (err as Error).message.replace(/^Invalid regular expression: \/.*\/[a-z]*: /, "");
      self.postMessage({ id, error: `정규식이 맞지 않아요.. (${reason})` });
      return;
    }
    const matches: RegexMatch[] = [];
    let total = 0;
    const all = flags.includes("g") ? text.matchAll(re) : [re.exec(text)].filter((m) => m !== null);
    for (const m of all) {
      if (total++ >= MAX_COUNT) break;
      if (matches.length < MAX_MATCHES) matches.push({ index: m.index ?? 0, text: m[0], groups: m.slice(1) });
    }
    self.postMessage({ id, matches, total, replaced: replacement ? text.replace(re, replacement) : "" });
  };
}
