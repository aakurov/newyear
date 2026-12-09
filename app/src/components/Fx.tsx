import { useEffect, useRef } from "react";
import type { LiveReaction } from "../../shared/types";
import { startConfetti } from "../lib/confetti";
import { useReducedMotion } from "../lib/hooks";

/** Shouts from the hall and from eliminated phones, floating up over the scene (5 s life, server-timed). */
export function ShoutLayer({ reactions }: { reactions: LiveReaction[] }) {
  return (
    <>
      {reactions.map((r) => (
        <div key={r.id} className="anim-shout" style={{ position: "absolute", left: `${r.xPercent}%`, bottom: 150, zIndex: 60, pointerEvents: "none" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "4px 18px 4px 5px",
              background: "#FFFCF0",
              border: "1.5px solid #DEC17A",
              borderRadius: 999,
              boxShadow: "0 8px 22px rgba(30,54,80,.14)",
              whiteSpace: "nowrap",
              fontSize: 22,
              fontWeight: 700,
              color: "#1E3650"
            }}
          >
            {r.senderCharacterId ? (
              <span style={{ width: 40, height: 40, borderRadius: "50%", background: "#E0F0F2", display: "grid", placeItems: "center", flex: "none" }}>
                <img src={`/assets/portraits/${r.senderCharacterId}.webp`} alt="" draggable={false} style={{ width: 36, height: 36, objectFit: "contain" }} />
              </span>
            ) : (
              <span style={{ width: 40, height: 40, borderRadius: "50%", background: "#FFE8DA", display: "grid", placeItems: "center", flex: "none", fontSize: 13, fontWeight: 800, color: "#8B453F" }}>
                ЗАЛ
              </span>
            )}
            <span style={{ opacity: 0.6 }}>{r.senderName}:</span>
            <span>{r.text}</span>
          </div>
        </div>
      ))}
    </>
  );
}

/** Circle wipe between scenes: closes on the old scene, opens on the new one. */
export function Iris({ mode }: { mode: "closing" | "opening" | null }) {
  if (!mode) return null;
  return <div className={`iris ${mode === "closing" ? "iris-closing" : "iris-opening"}`} />;
}

/** Paper confetti over the whole stage while `active`. */
export function Confetti({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!active || !canvas.current) return;
    return startConfetti(canvas.current, reduced, 150);
  }, [active, reduced]);
  if (!active) return null;
  return <canvas ref={canvas} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 80, pointerEvents: "none" }} />;
}
