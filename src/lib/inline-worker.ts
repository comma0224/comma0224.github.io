// Worker 를 따로 된 파일 없이 만든다 — 정적 내보내기(Turbopack)가 new Worker(new URL("./x.ts")) 의 파일을 변환하지 않고
// .ts 그대로 내보내서(12-05) 브라우저가 못 돌린다. body 는 바깥 것을 하나도 쓰지 않는 함수여야 한다(글자로 바뀌어 따로 돈다)
export function inlineWorker(body: () => void): Worker {
  const url = URL.createObjectURL(new Blob([`(${body.toString()})()`], { type: "text/javascript" }));
  const w = new Worker(url);
  URL.revokeObjectURL(url); // Worker 가 읽은 뒤라 바로 풀어도 된다
  return w;
}
