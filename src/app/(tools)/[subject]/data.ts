import fs from "node:fs";
import path from "node:path";
import raw from "@/content/study/subjects.json";
import { pad2 } from "@/lib/format";
import type { Track } from "./study";

// 학습 과목 — 빌드 때만 읽는다(서버 화면에서만 import: 목차 전체·검색 설명이 방문자 JS 에 실리지 않게)
// 자료는 옛 사이트(comma_old4)의 study* 를 변환한 것: 설명은 src/content/study/<id>/<nn>.html(미리 그린 HTML), 문제는 public/study/<id>/<nn>.json

export interface Chapter { title: string; body: boolean; ready: boolean; desc: string }
export interface Subject { id: string; name: string; track: Track; chapters: Chapter[] }

export const SUBJECTS = raw as Subject[];
const BY_SLUG = new Map(SUBJECTS.map((s) => [`study-${s.id}`, s]));

export const subjectOf = (slug: string) => BY_SLUG.get(slug);

export function chapterHtml(id: string, n: number) {
  const file = path.join(process.cwd(), "src/content/study", id, `${pad2(n)}.html`);
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}
