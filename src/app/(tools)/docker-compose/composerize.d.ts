declare module 'composerize' {
  // (명령, 기존 compose, 형식, 들여쓰기) → compose YAML
  export default function composerize(input: string, existing?: string | null, format?: string, indent?: number): string;
}
