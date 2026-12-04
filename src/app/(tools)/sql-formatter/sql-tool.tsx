"use client";

import type { KeywordCase, SqlLanguage } from "sql-formatter";
import { useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { runConvert, TextConverter } from "@/components/kit/text-converter";
import { LOAD_FAILED, useLazy } from "@/lib/use-lazy";
import { minifySql } from "./minify";

type Mode = "format" | "minify";

const MODES = [{ value: "format", label: "정리" }, { value: "minify", label: "한 줄로" }] as const;
const LANGUAGES: { value: SqlLanguage; label: string }[] = [
  { value: "sql", label: "표준 SQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mariadb", label: "MariaDB" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "sqlite", label: "SQLite" },
  { value: "plsql", label: "Oracle" },
  { value: "transactsql", label: "SQL Server" },
  { value: "bigquery", label: "BigQuery" },
];
const CASES: { value: KeywordCase; label: string }[] = [
  { value: "upper", label: "SELECT" },
  { value: "lower", label: "select" },
  { value: "preserve", label: "그대로" },
];
const INDENTS = [{ value: "2", label: "2칸" }, { value: "4", label: "4칸" }, { value: "tab", label: "탭" }] as const;

export function SqlTool() {
  const [mode, setMode] = useState<Mode>("format");
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState<SqlLanguage>("sql");
  const [keywordCase, setKeywordCase] = useState<KeywordCase>("upper");
  const [indent, setIndent] = useState<(typeof INDENTS)[number]["value"]>("2");
  // sql-formatter(약 80KB)는 처음 정리할 때 불러온다
  const { lib, error } = useLazy(() => import("sql-formatter"), !!input && mode === "format");

  const result = runConvert(input, (sql) => {
    if (mode === "minify") return minifySql(sql);
    if (error) throw new Error(LOAD_FAILED);
    if (!lib) return "";
    try {
      return lib.format(sql, { language, keywordCase, useTabs: indent === "tab", tabWidth: indent === "tab" ? 2 : Number(indent) });
    } catch (e) {
      throw new Error(`SQL 을 읽지 못했어요.. ${e instanceof Error ? e.message.split("\n")[0] : ""}`);
    }
  });

  return (
    <TextConverter
      head={<Segmented label="방식" options={MODES} value={mode} onChange={setMode} />}
      input={input}
      onInput={setInput}
      result={result}
      placeholder="select id, name from users u join orders o on o.user_id = u.id where o.total > 1000;"
      options={mode === "format" && (
        <>
          <Pick aria-label="DB 종류" options={LANGUAGES} value={language} onChange={setLanguage} className="w-36" />
          <Pick aria-label="키워드" options={CASES} value={keywordCase} onChange={setKeywordCase} className="w-28" />
          <Pick aria-label="들여쓰기" options={INDENTS} value={indent} onChange={setIndent} className="w-24" />
        </>
      )}
    />
  );
}
