import { useEffect, useRef, useState } from "react";

/** A CSS media query as state (false while rendering outside the browser). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches));
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, [query]);
  return matches;
}

/** True when the player asked the OS for less motion (accessibility setting). */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

/**
 * True on a phone that shows less than the full 844 pt canvas of the mockups: Safari with its
 * bars (about 664–750 pt), an iPhone SE, a standalone iPhone with the home-indicator zone.
 * The round screens then switch to the compact rhythm so the whole mini-game stays on screen.
 * Same query as the `@media (max-height: 869px)` block of index.css.
 */
export function useCompactViewport(): boolean {
  return useMediaQuery("(max-height: 869px)");
}

/** Warm the cache so sprites and backgrounds pop in already decoded. */
export function usePreload(urls: string[]) {
  const key = urls.join("|");
  useEffect(() => {
    if (typeof Image === "undefined") return;
    urls.forEach((u) => {
      if (!u) return;
      const img = new Image();
      img.decoding = "async";
      img.src = u;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/**
 * One of Mr. Mulyazh's short reaction windows (2.6 s). It runs on the phone's own frames and stands
 * still while the host pauses the game, like the round timer. Returns the ref of the bar whose
 * `scaleX` shows how much of the window is left. A stalled frame costs at most 250 ms of it.
 */
export function useReactionWindow(active: boolean, paused: boolean, ms: number, onExpire: () => void) {
  const bar = useRef<HTMLSpanElement | null>(null);
  const expire = useRef(onExpire);
  expire.current = onExpire;
  const pausedNow = useRef(paused);
  pausedNow.current = paused;

  useEffect(() => {
    if (!active) return;
    let left = ms;
    let last = performance.now();
    let raf = 0;
    const paint = () => {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, left / ms)})`;
    };
    const loop = (now: number) => {
      const dt = Math.min(250, Math.max(0, now - last));
      last = now;
      if (!pausedNow.current) left -= dt;
      paint();
      if (left <= 0) {
        expire.current();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    paint();
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, ms]);

  return bar;
}
