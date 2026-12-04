// nginx·Apache 접속 로그(combined·common) 분석 — 로그가 크면 나누기·세기가 오래 걸려 Worker 에서(inlineWorker 라 이 함수 밖의 것을 쓰지 않는다)

export type TopKey = "ip" | "path" | "status" | "error" | "agent";
export interface Top { value: string; count: number }
export interface LogSummary {
  parsed: number;
  skipped: number;
  ips: number;
  bytes: number;
  /** 로그에 적힌 시각 그대로 */
  first: string | null;
  last: string | null;
  /** 1xx~5xx */
  classes: [number, number, number, number, number];
  /** 0~23시 요청 수(로그 시간대 기준) */
  hours: number[];
  tops: Record<TopKey, Top[]>;
}
export interface LogRequest { id: number; text: string }
export interface LogResponse { id: number; summary: LogSummary }

export function logWorker() {
  const TOP_N = 20;
  // $remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent ["$http_referer" "$http_user_agent"]
  const LINE = /^(\S+) \S+ \S+ \[([^\]]+)\] "([^"]*)" (\d{3}) (\d+|-)(?: "[^"]*" "([^"]*)")?/;
  const add = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1);
  const top = (map: Map<string, number>) => [...map].sort((a, b) => b[1] - a[1]).slice(0, TOP_N).map(([value, count]) => ({ value, count }));

  function analyze(text: string): LogSummary {
    const maps = { ip: new Map<string, number>(), path: new Map<string, number>(), status: new Map<string, number>(), error: new Map<string, number>(), agent: new Map<string, number>() };
    const classes: LogSummary["classes"] = [0, 0, 0, 0, 0];
    const hours = Array<number>(24).fill(0);
    let lines = 0;
    let parsed = 0;
    let bytes = 0;
    let first: string | null = null;
    let last: string | null = null;
    for (const line of text.split("\n")) {
      if (!line.trim()) continue;
      lines++;
      const m = LINE.exec(line);
      if (!m) continue;
      parsed++;
      const [, ip, time, request, status, size, agent] = m;
      // 경로는 쿼리를 빼고 센다 — "GET /a?b=1 HTTP/1.1" → /a
      const path = (request.split(" ")[1] ?? request).split("?")[0] || "-";
      add(maps.ip, ip);
      add(maps.path, path);
      add(maps.status, status);
      if (status >= "400") add(maps.error, `${status} ${path}`);
      if (agent) add(maps.agent, agent);
      const cls = Number(status[0]) - 1;
      if (cls >= 0 && cls < 5) classes[cls]++;
      if (size !== "-") bytes += Number(size);
      const hour = Number(time.slice(12, 14)); // 10/Oct/2026:13:55:36 +0900
      if (hour >= 0 && hour < 24) hours[hour]++;
      first ??= time;
      last = time;
    }
    return {
      parsed, skipped: lines - parsed, ips: maps.ip.size, bytes, first, last, classes, hours,
      tops: { ip: top(maps.ip), path: top(maps.path), status: top(maps.status), error: top(maps.error), agent: top(maps.agent) },
    };
  }

  self.onmessage = (e: MessageEvent<LogRequest>) => {
    self.postMessage({ id: e.data.id, summary: analyze(e.data.text) } satisfies LogResponse);
  };
}
