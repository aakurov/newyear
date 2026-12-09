import { useEffect, useState } from "react";

/** True when the player asked the OS for less motion (accessibility setting). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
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
