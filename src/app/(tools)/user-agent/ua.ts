// User-Agent 글자에서 브라우저·OS·기기를 어림 — 위에서부터 먼저 맞는 것(Edge·웨일 등은 Chrome 글자도 함께 있어 앞에 둔다)

const BROWSERS: [string, RegExp][] = [
  ["카카오톡 인앱", /KAKAOTALK\/?\s?([\d.]+)?/i],
  ["네이버 앱", /NAVER\(inapp[^)]*\)|NAVER\/([\d.]+)/i],
  ["삼성 인터넷", /SamsungBrowser\/([\d.]+)/],
  ["웨일", /Whale\/([\d.]+)/],
  ["Edge", /Edg(?:e|A|iOS)?\/([\d.]+)/],
  ["Opera", /(?:OPR|OPiOS)\/([\d.]+)/],
  ["Firefox", /(?:Firefox|FxiOS)\/([\d.]+)/],
  ["Chrome", /(?:Chrome|CriOS)\/([\d.]+)/],
  ["Safari", /Version\/([\d.]+).*Safari/],
];

const OSES: [string, RegExp, ((v: string) => string)?][] = [
  ["iPadOS", /iPad.*OS ([\d_]+)/, (v) => v.replace(/_/g, ".")],
  ["iOS", /iPhone OS ([\d_]+)/, (v) => v.replace(/_/g, ".")],
  ["Android", /Android ([\d.]+)/],
  // UA 글자로는 윈도우 10 과 11 을 못 가른다(둘 다 NT 10.0) — 내 환경은 readEnv 가 UA-CH 로 다시 본다
  ["Windows", /Windows NT ([\d.]+)/, (v) => ({ "10.0": "10 / 11", "6.3": "8.1", "6.2": "8", "6.1": "7" })[v] ?? v],
  ["macOS", /Mac OS X ([\d_.]+)/, (v) => v.replace(/_/g, ".")],
  ["ChromeOS", /CrOS [^ ]+ ([\d.]+)/],
  ["Linux", /Linux/],
];

export interface UaInfo {
  browser: string;
  os: string;
  device: string;
  engine: string;
  bot: boolean;
}

export function parseUa(ua: string): UaInfo {
  const browser = BROWSERS.map(([name, re]) => [name, re.exec(ua)] as const).find(([, m]) => m);
  const os = OSES.map(([name, re, fmt]) => [name, re.exec(ua), fmt] as const).find(([, m]) => m);
  const version = (m: RegExpExecArray | null | undefined) => m?.[1]?.split(".").slice(0, 2).join(".");
  const osVersion = os?.[1]?.[1] ? (os[2] ? os[2](os[1][1]) : os[1][1]) : "";
  const tablet = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua);
  return {
    browser: browser ? [browser[0], version(browser[1])].filter(Boolean).join(" ") : "알 수 없음",
    os: os ? [os[0], osVersion].filter(Boolean).join(" ") : "알 수 없음",
    device: tablet ? "태블릿" : /Mobi|iPhone|Android/i.test(ua) ? "휴대폰" : "컴퓨터",
    engine: /Gecko\/\d/.test(ua) && /Firefox/.test(ua) ? "Gecko" : /Chrome|CriOS|Edg/.test(ua) && !/iPhone|iPad/.test(ua) ? "Blink" : /AppleWebKit/.test(ua) ? "WebKit" : "알 수 없음",
    bot: /bot|crawl|spider|slurp|headless/i.test(ua),
  };
}

type UaData = { getHighEntropyValues?: (hints: string[]) => Promise<{ platform?: string; platformVersion?: string }> };

/** 지금 브라우저 — 크롬 계열은 UA-CH 로 윈도우 11 을 가른다(platformVersion 13 이상) */
export async function readEnv(): Promise<[string, string][]> {
  const info = parseUa(navigator.userAgent);
  let os = info.os;
  try {
    const hi = await (navigator as unknown as { userAgentData?: UaData }).userAgentData?.getHighEntropyValues?.(["platformVersion"]);
    if (hi?.platform === "Windows" && hi.platformVersion) os = Number(hi.platformVersion.split(".")[0]) >= 13 ? "Windows 11" : "Windows 10";
  } catch {}
  return [
    ["브라우저", info.browser],
    ["운영체제", os],
    ["기기", info.device],
    ["화면 해상도", `${screen.width} × ${screen.height}`],
    ["창 크기", `${window.innerWidth} × ${window.innerHeight}`],
    ["픽셀 배율", String(window.devicePixelRatio)],
    ["언어", navigator.languages?.join(", ") || navigator.language],
    ["시간대", Intl.DateTimeFormat().resolvedOptions().timeZone],
    ["터치", navigator.maxTouchPoints > 0 ? `${navigator.maxTouchPoints}점` : "없음"],
    ["CPU 스레드", navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency}개` : "-"],
  ];
}
