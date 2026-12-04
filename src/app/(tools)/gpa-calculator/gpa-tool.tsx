"use client";

import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isObject, localValue } from "@/lib/local-value";
import { calc, type Course, floor2, GRADES, PASS, type Scale } from "./gpa";

interface Saved { scale: Scale; courses: Course[] }
const MAX = 40;
const blank = (): Course => ({ name: "", credit: "3", grade: "-" });
const initial: Saved = { scale: "4.5", courses: Array.from({ length: 6 }, blank) };
const store = localValue<Saved>("gpa-calculator:courses", initial, (v) =>
  isObject(v) && (v.scale === "4.5" || v.scale === "4.3") && Array.isArray(v.courses) && v.courses.every((c) => isObject(c) && typeof c.name === "string" && typeof c.credit === "string" && typeof c.grade === "string")
    ? (v as unknown as Saved) : undefined);

const SCALES = [{ value: "4.5", label: "4.5 만점" }, { value: "4.3", label: "4.3 만점" }] as const;
const CREDITS = ["0.5", "1", "2", "3", "4", "5", "6"].map((n) => ({ value: n, label: `${n}학점` }));

export function GpaTool() {
  const data = store.use();
  const { scale, courses } = data;
  const r = calc(scale, courses);
  const grades = [{ value: "-", label: "성적" }, ...[...GRADES[scale].map(([g]) => g), ...PASS].map((g) => ({ value: g, label: g }))];
  const update = (i: number, patch: Partial<Course>) => store.set({ ...data, courses: courses.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  // 만점을 바꾸면 그쪽에 없는 성적(A- 등)은 비운다
  const setScale = (s: Scale) => store.set({ scale: s, courses: courses.map((c) => (c.grade === "-" || PASS.includes(c.grade) || GRADES[s].some(([g]) => g === c.grade) ? c : { ...c, grade: "-" })) });

  return (
    <Columns>
      <Section title="과목" action={<Button size="sm" variant="ghost" onClick={() => store.set(initial)}>초기화</Button>}>
        <Segmented label="만점" options={SCALES} value={scale} onChange={setScale} />
        <div className="flex flex-col gap-inline">
          {courses.map((c, i) => (
            <div key={i} className="flex items-center gap-inline">
              <Input aria-label={`${i + 1}번 과목명`} placeholder={`과목 ${i + 1}`} className="h-8 min-w-0 flex-1" value={c.name} onChange={(e) => update(i, { name: e.target.value })} />
              <Pick aria-label={`${i + 1}번 학점`} className="w-24 shrink-0" options={CREDITS} value={c.credit} onChange={(v) => update(i, { credit: v })} />
              <Pick aria-label={`${i + 1}번 성적`} className="w-20 shrink-0" options={grades} value={c.grade} onChange={(v) => update(i, { grade: v })} />
              <RemoveButton label={`${i + 1}번 과목 빼기`} disabled={courses.length <= 1} onClick={() => store.set({ ...data, courses: courses.filter((_, j) => j !== i) })} />
            </div>
          ))}
        </div>
        <div>
          <Button size="sm" variant="outline" disabled={courses.length >= MAX} onClick={() => store.set({ ...data, courses: [...courses, blank()] })}>과목 추가</Button>
        </div>
      </Section>
      <Section title="결과">
        <Headline label={`평균 평점 (${scale} 만점)`} value={r.gpa === null ? "-" : floor2(r.gpa)} />
        <InfoList items={[["평점에 들어간 학점", `${r.graded}학점`], ["이수 학점 (F·NP 빼고)", `${r.earned}학점`], ["F 학점", `${r.failed}학점`]]} />
      </Section>
    </Columns>
  );
}
