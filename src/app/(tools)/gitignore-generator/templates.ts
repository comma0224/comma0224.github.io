// .gitignore 묶음 — 자주 쓰는 언어·도구·운영체제마다 흔히 빼는 것만 짧게(직접 정리)

export interface Template { key: string; label: string; kind: "언어·프레임워크" | "도구" | "운영체제"; lines: string[] }

export const TEMPLATES: Template[] = [
  { key: "node", label: "Node.js", kind: "언어·프레임워크", lines: ["node_modules/", "npm-debug.log*", "yarn-debug.log*", "yarn-error.log*", "pnpm-debug.log*", ".pnpm-store/", "coverage/", "*.tsbuildinfo"] },
  { key: "next", label: "Next.js", kind: "언어·프레임워크", lines: [".next/", "out/", "next-env.d.ts", ".vercel/"] },
  { key: "vite", label: "Vite·React", kind: "언어·프레임워크", lines: ["dist/", "dist-ssr/", "*.local"] },
  { key: "java", label: "Java", kind: "언어·프레임워크", lines: ["*.class", "*.jar", "*.war", "*.log", "hs_err_pid*", "replay_pid*"] },
  { key: "gradle", label: "Gradle", kind: "언어·프레임워크", lines: [".gradle/", "build/", "!gradle/wrapper/gradle-wrapper.jar", "!**/src/main/**/build/", "!**/src/test/**/build/"] },
  { key: "maven", label: "Maven", kind: "언어·프레임워크", lines: ["target/", "!.mvn/wrapper/maven-wrapper.jar", "dependency-reduced-pom.xml"] },
  { key: "spring", label: "Spring Boot", kind: "언어·프레임워크", lines: ["HELP.md", "application-local.properties", "application-local.yml", "*.log"] },
  { key: "python", label: "Python", kind: "언어·프레임워크", lines: ["__pycache__/", "*.py[cod]", ".venv/", "venv/", "*.egg-info/", ".pytest_cache/", ".mypy_cache/", ".ruff_cache/", "dist/", "build/", ".ipynb_checkpoints/"] },
  { key: "go", label: "Go", kind: "언어·프레임워크", lines: ["*.exe", "*.test", "*.out", "go.work", "go.work.sum", "vendor/"] },
  { key: "rust", label: "Rust", kind: "언어·프레임워크", lines: ["target/", "**/*.rs.bk", "*.pdb"] },
  { key: "android", label: "Android", kind: "언어·프레임워크", lines: ["*.apk", "*.aab", ".gradle/", "build/", "local.properties", "captures/", ".externalNativeBuild/", ".cxx/", "*.keystore", "*.jks"] },
  { key: "flutter", label: "Flutter", kind: "언어·프레임워크", lines: [".dart_tool/", ".flutter-plugins", ".flutter-plugins-dependencies", "build/", ".pub-cache/"] },
  { key: "unity", label: "Unity", kind: "언어·프레임워크", lines: ["[Ll]ibrary/", "[Tt]emp/", "[Oo]bj/", "[Bb]uild/", "[Bb]uilds/", "[Ll]ogs/", "[Uu]ser[Ss]ettings/", "*.csproj", "*.sln", "*.pidb.meta", "*.pdb.meta", "crashlytics-build.properties"] },
  { key: "env", label: "비밀 값(.env)", kind: "도구", lines: [".env", ".env.*", "!.env.example", "*.pem", "*.key"] },
  { key: "intellij", label: "IntelliJ", kind: "도구", lines: [".idea/", "*.iml", "*.ipr", "*.iws", "out/"] },
  { key: "vscode", label: "VS Code", kind: "도구", lines: [".vscode/*", "!.vscode/settings.json", "!.vscode/extensions.json", "*.code-workspace"] },
  { key: "docker", label: "Docker", kind: "도구", lines: ["docker-compose.override.yml", ".docker/"] },
  { key: "terraform", label: "Terraform", kind: "도구", lines: [".terraform/", "*.tfstate", "*.tfstate.*", "crash.log", "*.tfvars", "!example.tfvars", ".terraform.lock.hcl"] },
  { key: "macos", label: "macOS", kind: "운영체제", lines: [".DS_Store", ".AppleDouble", ".LSOverride", "._*", ".Spotlight-V100", ".Trashes"] },
  { key: "windows", label: "Windows", kind: "운영체제", lines: ["Thumbs.db", "ehthumbs.db", "Desktop.ini", "$RECYCLE.BIN/", "*.lnk"] },
  { key: "linux", label: "Linux", kind: "운영체제", lines: ["*~", ".fuse_hidden*", ".directory", ".Trash-*", ".nfs*"] },
];

/** 고른 묶음을 차례대로 — 같은 줄은 처음 한 번만 */
export function build(keys: readonly string[]) {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const t of TEMPLATES) {
    if (!keys.includes(t.key)) continue;
    const lines = t.lines.filter((l) => !seen.has(l));
    lines.forEach((l) => seen.add(l));
    if (lines.length) parts.push(`# ${t.label}\n${lines.join("\n")}`);
  }
  return parts.length ? `${parts.join("\n\n")}\n` : "";
}
