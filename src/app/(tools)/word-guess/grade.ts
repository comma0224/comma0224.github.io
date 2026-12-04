export type Mark = "correct" | "present" | "absent";

// 채점 — 같은 자모가 여러 번이면 정답에 있는 개수만큼만 노랑
export function grade(guess: string[], answer: string[]): Mark[] {
  const marks: Mark[] = guess.map((j, i) => (j === answer[i] ? "correct" : "absent"));
  const left: Record<string, number> = {};
  answer.forEach((j, i) => marks[i] !== "correct" && (left[j] = (left[j] ?? 0) + 1));
  guess.forEach((j, i) => {
    if (marks[i] === "correct" || !left[j]) return;
    marks[i] = "present";
    left[j]--;
  });
  return marks;
}
