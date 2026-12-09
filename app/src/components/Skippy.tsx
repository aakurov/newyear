import type { CSSProperties } from "react";
import { SKIPPY_ART } from "../../shared/roster";
import { INK, Panel, Txt } from "./ui";

/**
 * Skippy the paperclip's line at the bottom of a TV scene: a cream speech bar with the helper's
 * pad on its left edge (mockup: bar 1153×100, pad 77×100). The text rises in whenever it changes.
 */
export default function SkippyBar({
  text,
  x = 90,
  y = 604,
  w = 1150,
  h = 100,
  size = 24,
  style
}: {
  text: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <div style={style}>
      <Panel x={x} y={y} w={w} h={h} r={20} border="#D6BB7E" />
      <Panel x={x - 48} y={y - 2} w={78} h={h + 2} r={26} bg="#F0E8FA" border="#BDA6D0" />
      <img
        src={SKIPPY_ART}
        alt="Скиппи"
        draggable={false}
        className="fx-bob"
        style={{ position: "absolute", left: x - 44, top: y - 6, height: h + 4, transformOrigin: "50% 92%", pointerEvents: "none" }}
      />
      <Txt x={x + 44} y={y + 7} size={18} color={INK.skippy}>
        Скиппи
      </Txt>
      <div
        key={text}
        className="anim-rise"
        style={{
          position: "absolute",
          left: x + 44,
          top: y + 30,
          width: w - 66,
          fontSize: size,
          fontWeight: 700,
          lineHeight: 1.2,
          color: INK.tv,
          whiteSpace: "pre-line"
        }}
      >
        {text}
      </div>
    </div>
  );
}
