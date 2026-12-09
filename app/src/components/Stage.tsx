import { useEffect, useRef, useState, type ReactNode } from "react";

/** Design size of the FigCraft mockup: every coordinate in the TV scenes is in these pixels. */
export const STAGE_W = 1280;
export const STAGE_H = 720;

/**
 * Fixed 1280×720 stage scaled to fit the window (`contain`), so the TV layout never reflows:
 * on a 16:9 screen it fills everything, on anything else it is letterboxed on a dark blue.
 */
export default function Stage({ children, className }: { children: ReactNode; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / STAGE_W, el.clientHeight / STAGE_H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#1b2430" }}>
      <div
        className={className}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: STAGE_W,
          height: STAGE_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
          overflow: "hidden",
          background: "#fffcf0"
        }}
      >
        {children}
      </div>
    </div>
  );
}
