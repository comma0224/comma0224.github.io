// 브라우저에서 바로 보내는 HTTP 요청 — 상대 서버가 CORS 를 허용해야 응답을 읽을 수 있다

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const;
export type Method = (typeof METHODS)[number];

export interface RequestSpec {
  method: Method;
  url: string;
  headers: string; // "이름: 값" 한 줄씩
  body: string;
}

export interface ResponseInfo {
  status: number;
  statusText: string;
  ms: number;
  size: number;
  headers: [string, string][];
  body: string;
  json: boolean;
}

function parseHeaders(text: string) {
  const headers: [string, string][] = [];
  for (const line of text.split('\n')) {
    const at = line.indexOf(':');
    if (at <= 0) continue;
    headers.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
  }
  return headers;
}

export async function send(spec: RequestSpec, signal: AbortSignal): Promise<ResponseInfo> {
  const hasBody = !['GET', 'HEAD'].includes(spec.method) && spec.body !== '';
  const headers = new Headers(parseHeaders(spec.headers));
  if (hasBody && !headers.has('content-type') && /^\s*[[{]/.test(spec.body)) headers.set('content-type', 'application/json');
  const started = performance.now();
  const res = await fetch(spec.url, { method: spec.method, headers, body: hasBody ? spec.body : undefined, signal, credentials: 'omit', cache: 'no-store', redirect: 'follow' });
  const buffer = await res.arrayBuffer();
  const ms = performance.now() - started;
  const text = new TextDecoder().decode(buffer);
  const type = res.headers.get('content-type') ?? '';
  let body = text;
  let json = false;
  if (type.includes('json') || /^\s*[[{]/.test(text)) {
    try {
      body = JSON.stringify(JSON.parse(text), null, 2);
      json = true;
    } catch {
      // JSON 이 아니면 글자 그대로
    }
  }
  return { status: res.status, statusText: res.statusText, ms, size: buffer.byteLength, headers: [...res.headers.entries()], body, json };
}

const shellQuote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`;

export function toCurl(spec: RequestSpec) {
  const parts = ['curl'];
  if (spec.method !== 'GET') parts.push('-X', spec.method);
  parts.push(shellQuote(spec.url));
  for (const [name, value] of parseHeaders(spec.headers)) parts.push('-H', shellQuote(`${name}: ${value}`));
  if (!['GET', 'HEAD'].includes(spec.method) && spec.body) parts.push('--data-raw', shellQuote(spec.body));
  return parts.join(' ');
}
