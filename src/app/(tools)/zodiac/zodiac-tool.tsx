"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { useLazy } from "@/lib/use-lazy";

const ANIMALS = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
const STEMS = "갑을병정무기경신임계";
const BRANCHES = "자축인묘진사오미신유술해";
const HANJA_STEMS = "甲乙丙丁戊己庚辛壬癸";
const HANJA_BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
// 천간의 오행 색(갑을 청, 병정 적, 무기 황, 경신 백, 임계 흑)
const COLORS = ["푸른", "붉은", "황금", "흰", "검은"];

// [이름, 영문, 시작 월·일] — 다음 별자리 시작 전날까지
const SIGNS: [string, string, number, number][] = [
  ["물병자리", "Aquarius", 1, 20], ["물고기자리", "Pisces", 2, 19], ["양자리", "Aries", 3, 21], ["황소자리", "Taurus", 4, 20],
  ["쌍둥이자리", "Gemini", 5, 21], ["게자리", "Cancer", 6, 22], ["사자자리", "Leo", 7, 23], ["처녀자리", "Virgo", 8, 23],
  ["천칭자리", "Libra", 9, 23], ["전갈자리", "Scorpio", 10, 23], ["궁수자리", "Sagittarius", 11, 23], ["염소자리", "Capricorn", 12, 22],
];

function signOf(month: number, day: number) {
  const key = month * 100 + day;
  // 시작일이 지난 마지막 별자리, 1/20 앞이면 염소자리
  let i = 11;
  SIGNS.forEach((s, j) => { if (key >= s[2] * 100 + s[3]) i = j; });
  const [name, en, m, d] = SIGNS[i];
  const next = SIGNS[(i + 1) % 12];
  const end = new Date(2001, next[2] - 1, next[3] - 1);
  return { name, en, range: `${m}월 ${d}일 ~ ${end.getMonth() + 1}월 ${end.getDate()}일` };
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

export function ZodiacTool() {
  const [date, setDate] = useState("");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  // 띠는 음력 설에 바뀐다 — 1·2월생은 설 전이면 앞 해 띠(표가 있는 2050년까지, 그 뒤는 양력 해)
  const { lib } = useLazy(() => import("@/lib/lunar"), !!m);

  const info = m && lib ? (() => {
    const year = Number(m[1]);
    const ly = lib.fromSolar(year, Number(m[2]), Number(m[3]))?.lunar.year ?? year;
    return { ly, stem: mod(ly - 4, 10), branch: mod(ly - 4, 12), sign: signOf(Number(m[2]), Number(m[3])), beforeNewYear: ly < year };
  })() : null;

  return (
    <Columns>
      <Section title="생년월일">
        <DateField label="생년월일 (양력)" min="1900-01-01" max="2100-12-31" value={date} onChange={setDate} />
      </Section>
      <Section title="결과">
        {info && (
          <>
            <Headline label="띠 · 별자리" value={`${ANIMALS[info.branch]}띠 · ${info.sign.name}`} sub={`${COLORS[info.stem >> 1]} ${ANIMALS[info.branch]}의 해`} />
            <InfoList items={[
              ["간지", `${STEMS[info.stem]}${BRANCHES[info.branch]}년 (${HANJA_STEMS[info.stem]}${HANJA_BRANCHES[info.branch]}年)`],
              ["띠 기준", info.beforeNewYear ? "음력 설 전이라 앞 해 띠" : null],
              ["별자리", `${info.sign.name} (${info.sign.en})`],
              ["별자리 기간", info.sign.range],
              ["같은 띠인 해", [-24, -12, 12, 24].map((d) => info.ly + d).join(" · ")],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
