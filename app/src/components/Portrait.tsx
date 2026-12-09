import type { CSSProperties } from "react";
import { MULYAZH_PORTRAIT, charById } from "../../shared/roster";
import { hasPortrait } from "../../shared/artManifest";

interface PortraitProps {
  /** Character id or "mulyazh" */
  id: string;
  size: number;
  accent?: string;
  /** Amber highlight ring (the decider, a prize winner) */
  highlight?: boolean;
  grayscale?: boolean;
  style?: CSSProperties;
}

/** Circular v3 cartoon portrait; falls back to the real photo until a portrait is drawn. */
export function Portrait({ id, size, accent, highlight = false, grayscale = false, style }: PortraitProps) {
  const def = charById(id);
  const src = hasPortrait(id)
    ? id === "mulyazh"
      ? MULYAZH_PORTRAIT
      : `/assets/portraits/${id}.webp`
    : def?.photoUrl;
  const ring = accent ?? def?.accent ?? "#7C3AED";
  const isPhoto = src === def?.photoUrl;

  return (
    <div
      style={{
        width: size,
        height: size,
        flex: "none",
        borderRadius: "50%",
        border: `${Math.max(3, size * 0.045)}px solid var(--ink)`,
        boxShadow: highlight ? `0 0 0 ${Math.max(3, size * 0.05)}px #FEF08A` : "none",
        background: ring,
        overflow: "hidden",
        position: "relative",
        filter: grayscale ? "grayscale(1)" : "none",
        ...style
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          decoding="async"
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            objectFit: isPhoto ? "cover" : "contain",
            objectPosition: "center 18%"
          }}
        />
      ) : (
        <FaceGlyph />
      )}
    </div>
  );
}

/** Neutral "seat taken?" glyph for an empty slot (UI icon, not a character). */
export function FaceGlyph() {
  return (
    <div style={{ position: "absolute", inset: 0, background: "#E7E2D6" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "20%",
          width: "34%",
          aspectRatio: "1",
          borderRadius: "50%",
          background: "#B9B2A3",
          transform: "translateX(-50%)"
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "62%",
          width: "70%",
          height: "44%",
          borderRadius: "50% 50% 0 0",
          background: "#B9B2A3",
          transform: "translateX(-50%)"
        }}
      />
    </div>
  );
}
