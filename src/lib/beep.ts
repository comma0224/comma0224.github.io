// 짧은 알림음(사인파) — 타이머 끝·뽀모도로 단계 끝. 소리 파일 없이 브라우저가 만든다

let ctx: AudioContext | null = null;

/** 삑 times 번(0.25초 간격), 높이 hz */
export function beep(times = 3, hz = 880) {
  try {
    ctx ??= new AudioContext();
    const start = ctx.currentTime + 0.02;
    for (let i = 0; i < times; i++) {
      const t = start + i * 0.25;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  } catch {} // 소리를 못 내는 브라우저 — 알림 글만
}
