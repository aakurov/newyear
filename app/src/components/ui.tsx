import type { CSSProperties, ReactNode } from "react";
import { hasBg } from "../../shared/artManifest";

/** Ink colours of the mockup, in one place so the scenes stay consistent. */
export const INK = {
  tv: "#1E3650",
  scene: "#263A51",
  sub: "#38596E",
  body: "#415C71",
  timer: "#215CC2",
  good: "#266548",
  goodDeep: "#21583C",
  danger: "#8B453F",
  skippy: "#604279",
  board: "#684023"
} as const;

export const TV_FONT = '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif';

/** Board title face of the mockup («Доска почёта»). */
export const BOARD_FONT = '"Trebuchet MS", "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif';

/**
 * Font size that keeps every line of a headline inside `maxW`, never larger than the mockup's
 * size. Segoe UI 800 measures about 0.67 em per letter and 0.28 em per space (measured on the
 * longest roster names), so the estimate errs on the safe side and nothing wraps by accident.
 */
export function fitSize(text: string, base: number, maxW: number, floor = 24): number {
  const widest = Math.max(0, ...text.split("\n").map((line) => [...line].reduce((sum, ch) => sum + (ch === " " ? 0.28 : 0.67), 0)));
  return Math.max(floor, Math.min(base, maxW / Math.max(1, widest)));
}

/** «1 240» with a thin group separator. */
export function group(n: number): string {
  return n.toLocaleString("ru-RU");
}

/** Full-bleed illustrated background (`cover`): the TV art is painted at 16:9. */
export function Backdrop({ name, style, className }: { name: string; style?: CSSProperties; className?: string }) {
  const file = hasBg(`${name}.webp`) ? `${name}.webp` : hasBg(`${name}.jpg`) ? `${name}.jpg` : null;
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        background: file ? `#7fbf74 url("/assets/bg/${file}") center / cover no-repeat` : "#7fbf74",
        ...style
      }}
    />
  );
}

/**
 * A cream card with a thin 1.5 px line — the one panel style of the whole show.
 * The line is drawn as an overlay, so children are placed in the card's own mockup coordinates.
 */
export function Panel({
  x,
  y,
  w,
  h,
  bg = "#FFFCF0",
  border = "#DEC17A",
  bw = 1.5,
  r = 24,
  style,
  className,
  children
}: {
  x: number;
  y: number;
  w: number | string;
  h?: number;
  bg?: string;
  border?: string;
  bw?: number;
  r?: number;
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        background: bg,
        borderRadius: r,
        ...style
      }}
    >
      {children}
      {bw > 0 && (
        <div style={{ position: "absolute", inset: 0, border: `${bw}px solid ${border}`, borderRadius: r, pointerEvents: "none" }} />
      )}
    </div>
  );
}

/** Text placed at mockup coordinates. `pre-line` keeps the designed line breaks of the copy. */
export function Txt({
  x,
  y,
  w,
  size,
  weight = 800,
  color = INK.tv,
  align = "left",
  lh = 1.15,
  children,
  style,
  className
}: {
  x: number;
  y: number;
  w?: number | string;
  size: number;
  weight?: number;
  color?: string;
  align?: "left" | "center" | "right";
  lh?: number;
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        fontSize: size,
        fontWeight: weight,
        color,
        lineHeight: lh,
        textAlign: align,
        whiteSpace: "pre-line",
        ...style
      }}
    >
      {children}
    </div>
  );
}

/** A big one-tap button on the TV stage. */
export function Btn({
  x,
  y,
  w,
  h,
  r = 16,
  bg = "#FFD76C",
  border,
  bw = 1.5,
  color = INK.tv,
  size = 20,
  weight = 800,
  onClick,
  disabled,
  className,
  style,
  children,
  title
}: {
  x: number;
  y: number;
  /** Fixed width; omit it to size the button to its label */
  w?: number;
  h: number;
  r?: number;
  bg?: string;
  border?: string;
  bw?: number;
  color?: string;
  size?: number;
  weight?: number;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`btn ${className ?? ""}`}
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        minWidth: 0,
        borderRadius: r,
        background: bg,
        border: bw > 0 ? `${bw}px solid ${border ?? bg}` : "none",
        color,
        fontSize: size,
        fontWeight: weight,
        lineHeight: 1.1,
        padding: w === undefined ? "0 24px" : "0 12px",
        fontFamily: "inherit",
        ...style
      }}
    >
      {children}
    </button>
  );
}

/**
 * An illustration inside the rectangle the mockup gives it. The mockup fits images (`contain`)
 * into their boxes, so a box wider than the picture centres it — this does the same.
 */
export function Fit({
  src,
  x,
  y,
  w,
  h,
  className,
  style,
  alt = ""
}: {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  alt?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      decoding="async"
      className={className}
      style={{ position: "absolute", left: x, top: y, width: w, height: h, objectFit: "contain", pointerEvents: "none", ...style }}
    />
  );
}

/** The illustrated v3 portrait in a round pad; the pad colour shows through the transparent cut-out. */
export function Portrait({
  id,
  x,
  y,
  size,
  pad = "#E0F0F2",
  padSize,
  style,
  className,
  imgStyle
}: {
  id: string;
  x?: number;
  y?: number;
  size: number;
  pad?: string;
  padSize?: number;
  style?: CSSProperties;
  className?: string;
  imgStyle?: CSSProperties;
}) {
  const ps = padSize ?? size;
  const inset = (ps - size) / 2;
  return (
    <div
      className={className}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: ps,
        height: ps,
        borderRadius: "50%",
        background: pad,
        ...style
      }}
    >
      <img
        src={`/assets/portraits/${id}.webp`}
        alt=""
        draggable={false}
        style={{ position: "absolute", left: inset, top: inset, width: size, height: size, objectFit: "contain", pointerEvents: "none", ...imgStyle }}
      />
    </div>
  );
}

/** The round countdown chip of the round scenes: red and pulsing for the last five seconds. */
export function TimerChip({ left, total, paused }: { left: number; total: number; paused: boolean }) {
  const urgent = !paused && left <= 5 && left > 0;
  const secs = Math.max(0, left);
  const text = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <Panel x={1035} y={35} w={203} h={91} r={27} border="#E7C978" style={{ overflow: "hidden" }}>
      {paused && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 13, textAlign: "center", fontSize: 15, fontWeight: 800, letterSpacing: 3, color: INK.sub }}>
          ПАУЗА
        </div>
      )}
      <div
        className={urgent ? "anim-urgent" : undefined}
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          fontSize: paused ? 30 : 52,
          fontWeight: 800,
          lineHeight: 1,
          color: urgent ? "#DC2626" : INK.timer,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "-1px"
        }}
      >
        {text}
      </div>
      {total > 0 && (
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 8, height: 3, borderRadius: 2, background: "rgba(33,92,194,.12)", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${Math.max(0, Math.min(1, secs / total)) * 100}%`,
              borderRadius: 2,
              background: urgent ? "#DC2626" : "#215CC2",
              opacity: 0.35,
              transition: "width 240ms linear"
            }}
          />
        </div>
      )}
    </Panel>
  );
}
