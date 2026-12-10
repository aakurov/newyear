import type { ReactNode } from "react";

/* Pictograms exported from the FigCraft mockup as vector paths (no emoji, no icon font). */

const stroke = (color: string, width = 2) =>
  ({ fill: "none", stroke: color, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

function Svg({ vb, w, children, style }: { vb: string; w: number; children: ReactNode; style?: import("react").CSSProperties }) {
  return (
    <svg viewBox={vb} width={w} height={(w * Number(vb.split(" ")[3])) / Number(vb.split(" ")[2])} style={{ display: "block", flex: "none", ...style }} aria-hidden="true">
      {children}
    </svg>
  );
}

/** Bold green tick of the captcha tile. */
export function CheckIcon({ size = 26, color = "#235E46" }: { size?: number; color?: string }) {
  return (
    <Svg vb="0 0 26.2 21.2" w={size}>
      <path d="M0 11L9 19L24 0" transform="translate(1.1 1.1)" {...stroke(color, 2.2)} />
    </Svg>
  );
}

/** Small white tick for the green «connected» badges. */
export function TickIcon({ size = 14, color = "#FCFFEF" }: { size?: number; color?: string }) {
  return (
    <Svg vb="0 0 14.3 11.3" w={size}>
      <path d="M0 5L4 9L12 0" transform="translate(1.15 1.15)" {...stroke(color, 2.3)} />
    </Svg>
  );
}

/** Closed padlock of a taken character card. */
export function LockIcon({ size = 15, color = "#506470" }: { size?: number; color?: string }) {
  return (
    <Svg vb="0 0 15 18.24" w={size}>
      <path
        d="M2 9.02L2 6.32C2 2.107 3.5 0 6.5 0C9.5 0 11 2.107 11 6.32L11 9.02M0 9.02L0 16.24L13 16.24L13 9.02L0 9.02Z"
        transform="translate(1 1)"
        {...stroke(color, 2)}
      />
    </Svg>
  );
}

/** The customer's tray the outgoing sheets must not reach. */
export function BasketIcon({ width = 96 }: { width?: number }) {
  return (
    <svg viewBox="0 0 104 54" width={width} height={(width * 54) / 104} style={{ display: "block" }} aria-hidden="true">
      <path d="M20 13C33 -3 71 -3 84 13" transform="translate(0 1.5)" {...stroke("#86572C", 3)} fill="none" />
      <path d="M0 0L11 33.37L90 33.37L101 0L0 0Z" transform="translate(1.5 17)" fill="#FBC979" stroke="#86572C" strokeWidth={3} strokeLinejoin="round" />
      {[14, 27, 40, 53, 66, 79].map((x) => (
        <path key={x} d={`M${x} 5L${x + 3} 29`} transform="translate(1.5 17)" {...stroke("#AF7740", 2)} />
      ))}
    </svg>
  );
}

/** Blue cross of the top invite window («×», 48×48 tap target). */
export function CrossIcon({ size = 24, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "block" }} aria-hidden="true">
      <path d="M5 5L19 19M19 5L5 19" {...stroke(color, 3.2)} />
    </svg>
  );
}

/** Jira mark of the task card: a rounded blue tile with a tick. */
export function JiraIcon({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 30 30" width={size} height={size} style={{ display: "block" }} aria-hidden="true">
      <rect x="0" y="1.5" width="30" height="27" rx="8" fill="#C5D8F5" />
      <path d="M9 15L13.5 19.5L21.5 10.5" {...stroke("#225AA5", 2.8)} />
    </svg>
  );
}

/** Warning triangle of the host's «lost connection» alarm. */
export function AlertIcon({ size = 22, color = "#933E43" }: { size?: number; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: "block" }} aria-hidden="true">
      <path d="M12 3L22 20.5L2 20.5Z" {...stroke(color, 2.2)} />
      <path d="M12 9.5L12 14.5" {...stroke(color, 2.4)} />
      <path d="M12 17.4L12 17.5" {...stroke(color, 2.8)} />
    </svg>
  );
}
