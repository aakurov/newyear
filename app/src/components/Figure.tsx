import type { CSSProperties } from "react";
import { animScale, hasAnim, hasStill, hasSprite, poseScale } from "../../shared/artManifest";
import { animUrl, spriteUrl, stillUrl } from "../../shared/roster";
import { useReducedMotion } from "../lib/hooks";

interface Props {
  id: string;
  pose: string;
  /** Horizontal centre of the figure on the stage (or `x` for the left edge) */
  cx?: number;
  x?: number;
  top?: number;
  bottom?: number;
  /** Figure height in stage pixels; an animated loop is scaled by its frame/figure ratio */
  h: number;
  flip?: boolean;
  /** Play the AniCraft loop when one exists (default). Off = always the static cut-out. */
  live?: boolean;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
  imgStyle?: CSSProperties;
  alt?: string;
}

/**
 * A character on the TV stage: an animated WebP loop where AniCraft made one, otherwise the
 * static cut-out from the mockup. Both are feet-anchored transparent PNG/WebP art — never a
 * white box — and are placed by the mockup's coordinates.
 *
 * The outer box only positions (its transform centres the figure); `className` animations go to
 * an inner box, because a keyframe transform would otherwise overwrite the centring.
 */
export default function Figure({ id, pose, cx, x, top, bottom, h, live = true, flip = false, zIndex, className, style, imgStyle, alt = "" }: Props) {
  const reduced = useReducedMotion();
  const animate = live && !reduced && hasAnim(id, pose);
  const scale = animate ? animScale(id, pose) : 1;
  const src = animate
    ? animUrl(id, pose)
    : hasStill(id, pose)
      ? stillUrl(id, pose)
      : hasSprite(id, pose)
        ? spriteUrl(id, pose)
        : hasAnim(id, pose)
          ? animUrl(id, pose)
          : null;
  // A crouched pose is shorter in the sheet than `idle`: at its own scale the head stays the
  // size it has in `idle`, and the feet stay on the line (the box shrinks from the top).
  const height = Math.round(h * scale * poseScale(id, pose));
  // Anchored by the feet: a taller loop frame (e.g. arms raised) grows upwards, not downwards.
  const shiftUp = top !== undefined ? height - Math.round(h) : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: cx !== undefined ? cx : x,
        top: top !== undefined ? top - shiftUp : undefined,
        bottom,
        height,
        transform: cx !== undefined ? "translateX(-50%)" : undefined,
        zIndex,
        pointerEvents: "none",
        ...style
      }}
    >
      <div key={`${id}-${pose}-${animate ? "a" : "s"}`} className={className} style={{ height: "100%" }}>
        {src && (
          <img
            src={src}
            alt={alt}
            draggable={false}
            decoding="async"
            style={{
              display: "block",
              height: "100%",
              width: "auto",
              transform: flip ? "scaleX(-1)" : undefined,
              ...imgStyle
            }}
          />
        )}
      </div>
    </div>
  );
}
