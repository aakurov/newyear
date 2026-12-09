// Canvas confetti: 150+ paper pieces on one compositor-friendly layer (no per-piece DOM nodes).
// Pure decoration for the finale — a celebration is the one place a delight budget is allowed.

// No cream pieces: the canvas lies above the cream cards, where a cream flake is invisible and only
// shows up as a notch when it crosses a dark outline.
const COLORS = ["#F59E0B", "#22C55E", "#3B82F6", "#EC4899", "#A855F7", "#EF4444", "#FDE047"];

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  flip: number;
  vflip: number;
  color: string;
  round: boolean;
}

function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}

function makePiece(w: number, h: number, fromTop: boolean): Piece {
  return {
    x: rand(0, w),
    y: fromTop ? rand(-h * 0.3, -12) : rand(-h, 0),
    vx: rand(-28, 28),
    vy: rand(130, 260),
    w: rand(8, 15),
    h: rand(6, 11),
    rot: rand(0, Math.PI * 2),
    vr: rand(-3.6, 3.6),
    flip: rand(0, Math.PI * 2),
    vflip: rand(2.4, 6),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    round: Math.random() < 0.28
  };
}

/**
 * Starts the confetti rain on a canvas. Returns a stop function.
 * With reduced motion it draws a single still sprinkle instead of animating.
 */
export function startConfetti(canvas: HTMLCanvasElement, reduced = false, count = 170): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let w = 0;
  let h = 0;
  let dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const pieces: Piece[] = Array.from({ length: count }, () => makePiece(w, h, false));

  const draw = (p: Piece) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    // Flip around the vertical axis so the paper "tumbles".
    ctx.scale(1, Math.max(0.18, Math.abs(Math.cos(p.flip))));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.round) {
      ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
    } else {
      ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.fill();
    ctx.restore();
  };

  if (reduced) {
    for (const p of pieces) {
      p.y = rand(0, h);
      draw(p);
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }

  let raf = 0;
  let last = performance.now();
  let sway = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    sway += dt * 1.7;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.flip += p.vflip * dt;
      p.rot += p.vr * dt;
      p.x += (p.vx + Math.sin(sway + p.y * 0.012) * 26) * dt;
      p.y += p.vy * dt;
      if (p.y > h + 20) {
        // Recycle at the top so the celebration keeps raining.
        Object.assign(p, makePiece(w, h, true));
      }
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      draw(p);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  window.addEventListener("resize", resize);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}
