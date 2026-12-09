import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { LiveReaction } from "../../shared/types";
import { Portrait } from "./Portrait";
import { useReducedMotion } from "../lib/hooks";
import { startConfetti } from "../lib/confetti";

/** Full-stage canvas of falling paper for the finale. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!ref.current) return;
    return startConfetti(ref.current, reduced);
  }, [reduced]);
  return <canvas ref={ref} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 30 }} />;
}

/** Full-stage illustrated background image (`cover`). */
export function Backdrop({ src, dim = 0, tint, children }: { src: string | null; dim?: number; tint?: string; children?: ReactNode }) {
  return (
    <div style={{ position: "absolute", inset: 0, background: "#8CD3F8", backgroundImage: src ? `url(${src})` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}>
      {dim > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(20,25,35,${dim})` }} />}
      {tint && <div style={{ position: "absolute", inset: 0, background: tint }} />}
      {children}
    </div>
  );
}

/** Shouts from phones float up over the stage as comic bubbles. */
export function ShoutLayer({ reactions }: { reactions: LiveReaction[] }) {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 40, overflow: "hidden" }}>
      {reactions.map((r) => (
        <div
          key={r.id}
          className="anim-shout"
          style={{ position: "absolute", left: `${r.xPercent}%`, bottom: 200, transform: "translateX(-50%)" }}
        >
          <div style={shoutStyle}>
            {r.senderCharacterId ? (
              <Portrait id={r.senderCharacterId} size={44} />
            ) : (
              <div style={micStyle}>📣</div>
            )}
            <span style={{ whiteSpace: "nowrap" }}>{r.senderName}:</span>
            <span style={{ color: "#EA580C" }}>{r.text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const shoutStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  background: "#FFFBF2",
  border: "3.5px solid var(--ink)",
  borderRadius: 999,
  padding: "6px 22px 6px 8px",
  boxShadow: "0 5px 0 var(--ink)",
  fontWeight: 900,
  fontSize: 24,
  maxWidth: 760
};

const micStyle: CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: "50%",
  border: "3px solid var(--ink)",
  background: "#FDE047",
  display: "grid",
  placeItems: "center",
  fontSize: 22,
  flex: "none"
};

/** Dark circle wipe between phases (classic 2D cartoon transition). */
export function Iris({ mode }: { mode: "closing" | "opening" | null }) {
  if (!mode) return null;
  return <div className={`iris ${mode === "closing" ? "iris-closing" : "iris-opening"}`} />;
}
