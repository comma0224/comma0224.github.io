// ipwho.is — 무료·열쇠 없음·CORS 허용이라 브라우저에서 바로 묻는다(우리 서버를 거치지 않음)
export interface IpInfo {
  ip: string;
  success: boolean;
  message?: string;
  type?: string;
  continent?: string;
  country?: string;
  country_code?: string;
  region?: string;
  city?: string;
  postal?: string;
  latitude?: number;
  longitude?: number;
  calling_code?: string;
  flag?: { emoji?: string };
  connection?: { asn?: number; org?: string; isp?: string; domain?: string };
  timezone?: { id?: string; utc?: string };
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6 = /^[0-9a-fA-F:]+(%\w+)?$/;
export const isIp = (v: string) => IPV4.test(v) || (v.includes(":") && IPV6.test(v));

/** 빈 글자면 내 IP */
export async function lookupIp(ip: string): Promise<IpInfo> {
  let data: IpInfo;
  try {
    data = (await (await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`)).json()) as IpInfo;
  } catch {
    throw new Error("조회하지 못했어요.. 잠시 뒤에 다시 해 주세요");
  }
  if (!data.success) throw new Error(`조회하지 못했어요.. ${data.message ?? ""}`.trim());
  return data;
}
