import type { CSSProperties, ReactNode } from "react";
import type { SpritePose } from "../../shared/types";
import { animUrl, spriteUrl } from "../../shared/roster";
import { hasAnim, hasSprite, animScale } from "../../shared/artManifest";
import { Portrait } from "./Portrait";
import { useReducedMotion } from "../lib/hooks";

export type AnyPose = SpritePose | "smug" | "steal" | "trap" | "caught";

interface SpriteProps {
  id: string;
  pose: AnyPose;
  /** Height in stage pixels; width follows the artwork. */
  height: number;
  alt: string;
  /** Horizontal centre of the figure, in px from the left of its positioned parent. */
  x: number;
  /** Distance from the figure's feet to the bottom edge of its positioned parent. */
  bottom: number;
  style?: CSSProperties;
  className?: string;
  /** Mirror the artwork (e.g. to face the other side of the stage). */
  flip?: boolean;
  /** Soft contact shadow so the figure sits on the ground. */
  shadow?: boolean;
  /** Stagger for the entrance/loop animation, in ms. */
  delay?: number;
  /** Transform origin for the class animation (feet by default; "50% 50%" for spins). */
  origin?: string;
}

/**
 * Live AniCraft sprite (transparent animated WebP). Falls back to the static cut-out,
 * then to a portrait token — the manifest tells us which files really exist, so we never 404.
 *
 * Positioning note: x/bottom are relative to the nearest *positioned* parent. A parent that
 * animates a CSS transform becomes such a parent too, so inside animated cards pass local
 * coordinates (see OutcomeScene).
 */
export function Sprite({ id, pose, height, alt, x, bottom, style, className, flip = false, shadow = true, delay = 0, origin = "50% 100%" }: SpriteProps) {
  const reduced = useReducedMotion();
  // The WebP loop brings its own motion; with reduced motion requested the still cut-out is used instead.
  const live = reduced ? (hasSprite(id, pose) ? spriteUrl(id, pose) : null) : hasAnim(id, pose) ? animUrl(id, pose) : hasSprite(id, pose) ? spriteUrl(id, pose) : null;

  if (!live) {
    return <PortraitToken id={id} x={x} bottom={bottom} height={height} className={className} style={style} delay={delay} origin={origin} />;
  }

  // A loop with head-room for a jump ships in a taller frame; scale it back to the figure's size.
  const frameHeight = Math.round(height * animScale(id, pose));

  return (
    <div style={{ position: "absolute", left: x, bottom, width: 0, height: 0, ...style }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, transform: "translateX(-50%)" }}>
        <div className={className} style={{ position: "relative", transformOrigin: origin, animationDelay: delay ? `${delay}ms` : undefined }}>
          {shadow && (
            <div
              style={{
                position: "absolute",
                left: "50%",
                bottom: -6,
                width: height * 0.62,
                height: Math.max(14, height * 0.07),
                transform: "translateX(-50%)",
                background: "radial-gradient(ellipse at center, rgba(30,36,48,0.3) 0%, rgba(30,36,48,0) 70%)",
                pointerEvents: "none"
              }}
            />
          )}
          <img
            src={live}
            alt={alt}
            draggable={false}
            decoding="async"
            style={{
              display: "block",
              height: frameHeight,
              width: "auto",
              transform: flip ? "scaleX(-1)" : undefined,
              filter: "drop-shadow(0 3px 0 rgba(30,36,48,0.12))"
            }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Motion class for a sprite on stage: a character with an animated WebP already trembles, bounces
 * or jumps inside the loop, so it only gets the entrance pop; stills and tokens take the CSS motion.
 */
export function liveClass(id: string, pose: string, still: string): string {
  return hasAnim(id, pose) ? "anim-pop" : still;
}

interface TokenProps {
  id: string;
  x: number;
  bottom: number;
  height: number;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  origin?: string;
}

/**
 * "Photo on a stand" used until a character's full-body art exists: v3 face, pole and a plinth.
 * Sized after the other sprites on stage so the trap never looks empty.
 */
function PortraitToken({ id, x, bottom, height, className, style, delay = 0, origin = "50% 100%" }: TokenProps) {
  const size = Math.round(Math.min(196, height * 0.56));
  const plinth = Math.max(30, Math.round(height * 0.075));
  const pole = Math.max(28, height - size - plinth);
  return (
    <div style={{ position: "absolute", left: x, bottom, width: 0, height: 0, ...style }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, transform: "translateX(-50%)" }}>
        <div className={className} style={{ position: "relative", transformOrigin: origin, animationDelay: delay ? `${delay}ms` : undefined }}>
          <div className="anim-bob" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Portrait id={id} size={size} />
            <div style={{ width: 14, height: pole, background: "var(--ink)", marginTop: -6 }} />
            {/* Plain plinth: the scene prints the name on its own tag under the feet */}
            <div style={{ width: size * 0.62, height: plinth, background: "#FFFBF2", borderTop: `3.5px solid var(--ink)`, borderRadius: "0 0 12px 12px", boxShadow: "0 5px 0 var(--ink)", marginTop: -2 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function NamePill({ children, color = "#FFFBF2", textColor = "#1E2430", style }: { children: ReactNode; color?: string; textColor?: string; style?: CSSProperties }) {
  return (
    <div
      style={{
        display: "inline-block",
        background: color,
        color: textColor,
        border: "3px solid var(--ink)",
        borderRadius: 999,
        padding: "3px 16px",
        fontSize: 20,
        fontWeight: 900,
        whiteSpace: "nowrap",
        boxShadow: "0 3px 0 var(--ink)",
        lineHeight: 1.2,
        ...style
      }}
    >
      {children}
    </div>
  );
}
