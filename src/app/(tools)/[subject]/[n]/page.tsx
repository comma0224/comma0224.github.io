import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/status";
import { ToolPage } from "@/components/tools/tool-page";
import { chapterHtml, SUBJECTS, subjectOf } from "../data";
import { Practice } from "../practice";
import { StudyHtml } from "../study-html";

// 목차 하나 — 설명(빌드 때 HTML 로 구워 검색엔진이 읽는다) + 연습 문제(누를 때 받음)
export const dynamicParams = false;
// 부모 값이 오면 그 과목 목차만, 안 오면(개발 서버가 한 주소만 볼 때) 모든 과목·목차
export async function generateStaticParams({ params }: { params?: Promise<{ subject?: string }> | { subject?: string } }) {
  const subject = subjectOf((await params)?.subject ?? "");
  const list = subject ? [subject] : SUBJECTS;
  return list.flatMap((s) => s.chapters.map((_, i) => ({ subject: `study-${s.id}`, n: String(i + 1) })));
}

type Props = { params: Promise<{ subject: string; n: string }> };

async function load(params: Props["params"]) {
  const { subject: slug, n: raw } = await params;
  const subject = subjectOf(slug);
  const n = Number(raw);
  const chapter = subject?.chapters[n - 1];
  if (!subject || !chapter) notFound();
  return { slug, subject, n, chapter };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, subject, n, chapter } = await load(params);
  return { title: `${n}. ${chapter.title} — ${subject.name}`, description: chapter.desc, alternates: { canonical: `/${slug}/${n}/` } };
}

export default async function Page({ params }: Props) {
  const { slug, subject, n, chapter } = await load(params);
  const html = chapterHtml(subject.id, n);
  const total = subject.chapters.length;
  const nextHref = n < total ? `/${slug}/${n + 1}/` : null;
  return (
    <ToolPage slug={slug}>
      <nav aria-label="목차" className="flex flex-wrap items-center gap-inline text-sm">
        <Link href={`/${slug}/`} className="text-primary-text hover:underline">목차</Link>
        <span className="text-muted-foreground">›</span>
        <span className="min-w-0 flex-1 truncate">{n}. {chapter.title}</span>
        {n > 1 && <Link href={`/${slug}/${n - 1}/`} className="text-primary-text hover:underline">이전</Link>}
        {nextHref && <Link href={nextHref} className="text-primary-text hover:underline">다음</Link>}
      </nav>
      <article className="flex flex-col gap-group">
        <h2 className="text-xl font-bold">{n}. {chapter.title}</h2>
        {html ? <StudyHtml html={html} /> : <EmptyState />}
      </article>
      {chapter.ready && <Practice id={subject.id} n={n} total={total} nextHref={nextHref} />}
    </ToolPage>
  );
}
