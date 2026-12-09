import type { CSSProperties, ReactNode } from "react";
import { Portrait } from "./Portrait";

interface DialogueProps {
  speakerId: string;
  nameTag: string;
  tagColor?: string;
  tagTextColor?: string;
  /** "Никита вещает с удалёнки" — greyscale face and a slate tag */
  remote?: boolean;
  text: ReactNode;
  action?: ReactNode;
  style?: CSSProperties;
  tail?: "left" | "top";
}

/**
 * Dora-style narrator bar: cream box, thick ink outline, round face on the left edge and a
 * little tail. The tail is a rotated square (CSS only), so no primitive SVG is involved.
 */
export function Dialogue({ speakerId, nameTag, tagColor = "#2563EB", tagTextColor = "#FFFFFF", remote = false, text, action, style, tail = "left" }: DialogueProps) {
  const tag = remote ? "#64748B" : tagColor;
  return (
    <div className="comic-card" style={{ display: "flex", alignItems: "center", gap: 26, padding: "20px 28px 20px 132px", position: "relative", ...style }}>
      {tail === "left" && (
        <div
          style={{
            position: "absolute",
            left: -20,
            top: "50%",
            width: 36,
            height: 36,
            background: "var(--cream)",
            borderLeft: "3.5px solid var(--ink)",
            borderBottom: "3.5px solid var(--ink)",
            transform: "translateY(-50%) rotate(45deg)"
          }}
        />
      )}
      <div style={{ position: "absolute", left: 20, top: "50%", transform: "translateY(-50%)" }}>
        <Portrait id={speakerId} size={98} grayscale={remote} />
      </div>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        <span
          style={{
            alignSelf: "flex-start",
            background: tag,
            color: tagTextColor,
            padding: "3px 18px",
            borderRadius: 999,
            fontWeight: 900,
            fontSize: 20,
            border: "3px solid var(--ink)",
            whiteSpace: "nowrap",
            lineHeight: 1.25
          }}
        >
          {nameTag}
        </span>
        <div style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.28 }}>{text}</div>
      </div>
      {action}
    </div>
  );
}

/** Small floating speech bubble for a character on stage (taunts, cries for help). */
export function Bubble({ children, tone = "#FFFBF2", color = "#1E2430", style, tailAt = "bottom" }: { children: ReactNode; tone?: string; color?: string; style?: CSSProperties; tailAt?: "bottom" | "left" | "right" }) {
  return (
    <div
      className="anim-bubble"
      style={{
        position: "relative",
        display: "inline-block",
        background: tone,
        color,
        border: "3.5px solid var(--ink)",
        borderRadius: 24,
        padding: "12px 22px",
        fontWeight: 900,
        boxShadow: "0 5px 0 var(--ink)",
        maxWidth: 520,
        ...style
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          width: 26,
          height: 26,
          background: tone,
          ...(tailAt === "bottom"
            ? { left: "50%", bottom: -15, borderRight: "3.5px solid var(--ink)", borderBottom: "3.5px solid var(--ink)", transform: "translateX(-50%) rotate(45deg)" }
            : tailAt === "left"
              ? { left: -15, top: "50%", borderLeft: "3.5px solid var(--ink)", borderBottom: "3.5px solid var(--ink)", transform: "translateY(-50%) rotate(45deg)" }
              : { right: -15, top: "50%", borderRight: "3.5px solid var(--ink)", borderTop: "3.5px solid var(--ink)", transform: "translateY(-50%) rotate(45deg)" })
        }}
      />
    </div>
  );
}
