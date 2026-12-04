export type Noise = "white" | "pink" | "brown";
const SECONDS = 4; // 되풀이할 소리 길이

/** 소리 버퍼 — 핑크는 Paul Kellet 필터, 브라운은 누적 적분. 이어 붙일 때 딸깍 소리가 나지 않게 양끝을 줄인다 */
export function makeBuffer(ctx: AudioContext, noise: Noise) {
  const length = ctx.sampleRate * SECONDS;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (noise === "white") data[i] = white * 0.5;
    else if (noise === "pink") {
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    } else {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
  }
  const fade = Math.floor(ctx.sampleRate * 0.05);
  for (let i = 0; i < fade; i++) {
    data[i] *= i / fade;
    data[length - 1 - i] *= i / fade;
  }
  return buffer;
}
