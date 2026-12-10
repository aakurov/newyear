import { useEffect, useRef } from "react";
import { startConfetti } from "../lib/confetti";
import { useReducedMotion } from "../lib/hooks";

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
