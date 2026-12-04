"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/lib/async";
import { isIp, lookupIp, type IpInfo } from "./ip";

export function IpTool() {
  const [query, setQuery] = useState("");
  const [info, setInfo] = useState<IpInfo | null>(null);
  const action = useAction();

  const lookup = (ip: string) =>
    action.run(async () => {
      const data = await lookupIp(ip);
      setInfo(data);
      setQuery(data.ip);
    });

  // 열면 내 IP 부터 — 이 도구를 여는 사람은 대개 그걸 보러 온다
  useEffect(() => { void lookup(""); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번

  const map = info?.latitude !== undefined ? `https://www.openstreetmap.org/?mlat=${info.latitude}&mlon=${info.longitude}#map=11/${info.latitude}/${info.longitude}` : "";

  return (
    <div className="flex flex-col gap-group">
      <form
        className="flex flex-wrap items-center gap-inline"
        onSubmit={(e) => {
          e.preventDefault();
          const ip = query.trim();
          if (!isIp(ip)) return toast("IP 주소 형식이 아니에요.. 8.8.8.8 처럼 적어 주세요", "warning");
          void lookup(ip);
        }}
      >
        <Input aria-label="IP 주소" className="h-9 min-w-0 flex-1 font-mono md:max-w-80" placeholder="8.8.8.8" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="submit" disabled={action.busy}>조회</Button>
        <Button variant="outline" disabled={action.busy} onClick={() => void lookup("")}>내 IP</Button>
        {action.busy && <Spinner size="sm" />}
      </form>
      {info && (
        <>
          <div className="flex flex-wrap items-center gap-inline rounded-md border p-group">
            <span className="font-mono text-2xl font-semibold break-all">{info.ip}</span>
            <span className="text-sm text-muted-foreground">{info.flag?.emoji} {[info.country, info.city].filter(Boolean).join(" · ")}</span>
            <span className="ml-auto">
              <CopyButton text={info.ip} />
            </span>
          </div>
          <Columns>
            <Section title="위치">
              <InfoList
                items={[
                  ["대륙", info.continent],
                  ["국가", info.country && `${info.country} (${info.country_code})`],
                  ["지역", info.region],
                  ["도시", info.city],
                  ["우편번호", info.postal],
                  ["좌표", map && <a href={map} target="_blank" rel="noreferrer" className="text-primary-text hover:underline">{info.latitude}, {info.longitude}</a>],
                  ["국가 번호", info.calling_code && `+${info.calling_code}`],
                ]}
              />
            </Section>
            <Section title="네트워크">
              <InfoList
                items={[
                  ["종류", info.type],
                  ["통신사", info.connection?.isp],
                  ["조직", info.connection?.org !== info.connection?.isp ? info.connection?.org : undefined],
                  ["ASN", info.connection?.asn && `AS${info.connection.asn}`],
                  ["도메인", info.connection?.domain],
                  ["시간대", info.timezone?.id && `${info.timezone.id} (UTC${info.timezone.utc})`],
                ]}
              />
            </Section>
          </Columns>
        </>
      )}
    </div>
  );
}
