import { notFound } from "next/navigation";
import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { SUBJECTS, subjectOf } from "./data";
import { SubjectHome } from "./subject-home";

// 학습 과목 하나 = 도구 하나(/study-<과목>) — 옛 사이트처럼(사용자 10-22). 목록은 lib/study-tools(변환기가 만듦)
export const dynamicParams = false;
export const generateStaticParams = () => SUBJECTS.map((s) => ({ subject: `study-${s.id}` }));

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props) {
  return toolMetadata((await params).subject);
}

export default async function Page({ params }: Props) {
  const { subject: slug } = await params;
  const subject = subjectOf(slug);
  if (!subject) notFound();
  return (
    <ToolPage slug={slug}>
      <SubjectHome id={subject.id} slug={slug} chapters={subject.chapters.map((c) => c.title)} />
    </ToolPage>
  );
}
