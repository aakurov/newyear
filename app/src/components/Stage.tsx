import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

export const STAGE_W = 1920;
export const STAGE_H = 1080;

/**
 * The whole TV show is authored on a fixed 1920×1080 canvas and scaled to fit the projector.
 * Layout can therefore never collide at 1366×768, 720p or 4K — only the scale changes.
 */
export default function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(() => fit());

  useEffect(() => {
    const onResize = () => setScale(fit());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#0d1119", overflow: "hidden" }}>
      {/* Centred by an explicit translate, not by grid/flex centring: a track wider than the viewport is
          start-aligned, so on any screen smaller than 1920×1080 the canvas would slide to the bottom-right
          and get cropped. In `translate(-50%, -50%) scale(k)` the translate comes last and is measured on
          the unscaled box, so the scaled canvas lands exactly in the middle. */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: STAGE_W,
          height: STAGE_H,
          overflow: "hidden",
          transform: `translate(-50%, -50%) scale(${scale})`,
          background: "#8cd3f8"
        }}
      >
        {children}
      </div>
    </div>
  );
}

function fit(): number {
  if (typeof window === "undefined") return 1;
  return Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
}
