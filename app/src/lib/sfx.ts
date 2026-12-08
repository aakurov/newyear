// Lightweight offline cartoon SFX using Web Audio API (no external audio files needed)
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function playTone(freq: number, duration = 0.12, type: OscillatorType = "triangle", gainVal = 0.14) {
  try {
    const c = getCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    g.gain.setValueAtTime(gainVal, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  } catch {
    // Ignore audio errors on iOS Safari before gesture unlock
  }
}

export function sfxPop() {
  playTone(540, 0.08, "sine", 0.15);
  setTimeout(() => playTone(760, 0.09, "sine", 0.12), 45);
}

export function sfxSuccess() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.18, "triangle", 0.16), i * 80);
  });
}

export function sfxFail() {
  [360, 310, 260, 195].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.22, "sawtooth", 0.1), i * 110);
  });
}

export function sfxTick() {
  playTone(880, 0.05, "square", 0.05);
}
