// Offline cartoon SFX synthesised with Web Audio — no audio files to download in a restaurant.
let ctx: AudioContext | null = null;
let unlocked = false;
let muted = false;

/** The host's «Выключить звук»: every cue from now on is skipped. */
export function setSfxMuted(value: boolean) {
  muted = value;
}

export function isSfxMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  return ctx;
}

/** Call from a real user gesture: iOS Safari refuses to start audio before the first tap. */
export function unlockAudio() {
  const c = getCtx();
  if (c && c.state !== "running") {
    c.resume().catch(() => {});
  }
  unlocked = true;
}

if (typeof window !== "undefined") {
  // The very first tap or key anywhere unlocks audio for the rest of the session.
  for (const ev of ["pointerdown", "touchstart", "keydown"]) {
    window.addEventListener(ev, () => unlockAudio(), { passive: true, once: true });
  }
}

function tone(freq: number, duration = 0.12, type: OscillatorType = "triangle", gainVal = 0.14, delay = 0, slideTo?: number) {
  const c = getCtx();
  if (!c || !unlocked || muted) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gainVal, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  } catch {
    // Ignore audio errors on iOS Safari before gesture unlock
  }
}

export function sfxPop() {
  tone(540, 0.08, "sine", 0.15);
  tone(760, 0.09, "sine", 0.12, 0.045);
}

export function sfxClick() {
  tone(420, 0.05, "square", 0.05);
}

export function sfxSuccess() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, "triangle", 0.16, i * 0.08));
}

export function sfxFail() {
  [360, 310, 260, 195].forEach((f, i) => tone(f, 0.22, "sawtooth", 0.08, i * 0.11));
}

export function sfxTick() {
  tone(880, 0.05, "square", 0.05);
}

/** Two-tone alarm for the ×2 overflow reset in the deploy calculator. */
export function sfxSiren() {
  for (let i = 0; i < 3; i++) {
    tone(660, 0.14, "square", 0.07, i * 0.3);
    tone(440, 0.14, "square", 0.07, i * 0.3 + 0.15);
  }
}

/** Paper trap: a quick upward whoosh. */
export function sfxWhoosh() {
  tone(300, 0.28, "sine", 0.12, 0, 1400);
}

/** Someone is being pulled into the vortex. */
export function sfxSuck() {
  tone(900, 0.9, "sine", 0.12, 0, 90);
  tone(600, 0.9, "triangle", 0.08, 0.1, 60);
}

export function sfxChime() {
  [784, 988, 1175].forEach((f, i) => tone(f, 0.16, "sine", 0.1, i * 0.07));
}
