import type { ReactNode } from "react";
import type { CaptchaIcon } from "../../shared/games";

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

/** The twelve captcha tiles of the mockup, drawn at any size. */
export function Glyph({ icon, size = 26 }: { icon: CaptchaIcon; size?: number }) {
  switch (icon) {
    case "crutch":
      return (
        <Svg vb="0 0 16 25" w={(size * 16) / 25}>
          <path d="M0 0L14 0M2 3L10 23M12 3L5 23M3 10L11 10" transform="translate(1 1)" {...stroke("#225AA5")} />
        </Svg>
      );
    case "dumpling":
      return (
        <Svg vb="0 0 27 20.864" w={size * 1.3}>
          <path d="M7 4.815L9 8.815M14 2.815L15 8.815M0 14.815C2 2.815 6 -1.519 12 1.815C17.333 -2.852 21.667 1.481 25 14.815C16.333 20.148 8 20.148 0 14.815Z" transform="translate(1 1.049)" {...stroke("#225AA5")} />
        </Svg>
      );
    case "mug":
      return (
        <Svg vb="0 0 27.065 21" w={size * 1.29}>
          <path d="M18 3C26.667 3 27.333 6 20 12L18 12M0 0L18 0L17 19L2 19L0 0Z" transform="translate(1 1)" {...stroke("#225AA5")} />
        </Svg>
      );
    case "monitor":
      return (
        <Svg vb="0 0 26 24" w={size * 1.08}>
          <path d="M0 0L24 0L24 17L0 17L0 0Z" transform="translate(1 1)" fill="#CFDEFF" />
          <path d="M12 17L12 22M5 22L19 22M0 0L24 0L24 17L0 17L0 0Z" transform="translate(1 1)" {...stroke("#205AAA")} />
        </Svg>
      );
    case "leaf":
      return (
        <Svg vb="0 0 25.04 23.333" w={size}>
          <path d="M0.04 21L16.04 8M0.04 21C-0.627 9 7.04 2 23.04 0C21.04 16 13.373 23 0.04 21Z" {...stroke("#225AA5")} />
        </Svg>
      );
    case "cat":
      return (
        <Svg vb="0 0 23 25.893" w={(size * 23) / 25.893}>
          <path d="M5 12L7 12M14 12L16 12M0 7L0 0L7 5L16 5L21 0L21 15C17.667 23.667 12 26 4 22L0 15L0 7Z" {...stroke("#225AA5")} />
        </Svg>
      );
    case "stamp":
      return (
        <Svg vb="0 0 21 25" w={(size * 21) / 25}>
          <path d="M3 17L7 11C3.667 3.667 4.667 0 10 0C14.667 0 15.667 3.667 13 11L16 17M0 23L19 23L19 17L0 17L0 23Z" {...stroke("#225AA5")} />
        </Svg>
      );
    case "printer":
      return (
        <Svg vb="0 0 26 27" w={(size * 26) / 27}>
          <path d="M5 8L5 0L20 0L20 8M4 20L0 20L0 8L24 8L24 20L21 20M5 15L20 15L20 25L5 25L5 15Z" {...stroke("#225AA5")} />
        </Svg>
      );
    case "file":
      return (
        <Svg vb="0 0 21 27" w={(size * 21) / 27}>
          <path d="M12 0L12 8L19 8M5 13L14 13M5 18L14 18M0 0L12 0L19 7L19 25L0 25L0 0Z" {...stroke("#225AA5")} />
        </Svg>
      );
    case "patch":
      return (
        <Svg vb="0 0 24 27" w={(size * 24) / 27}>
          <path
            d="M0 6L7 6L7 3C7 1 8.333 0 11 0C13.667 0 15 1 15 3L15 6L22 6L22 13L19 13C16.333 13 15 14 15 16C15 18 16.333 19 19 19L22 19L22 25L0 25L0 18L3 18C5.667 18 7 17 7 15C7 13 5.667 12 3 12L0 12L0 6Z"
            {...stroke("#725084")}
          />
        </Svg>
      );
    case "testprod":
      return (
        <Svg vb="0 0 24 26" w={(size * 24) / 26}>
          <path d="M0 8L22 8M0 16L22 16M5 4L6 4M5 12L6 12M5 20L6 20M0 0L22 0L22 24L0 24L0 0Z" {...stroke("#286444")} />
        </Svg>
      );
    case "emptyact":
      return (
        <Svg vb="0 0 20 26" w={(size * 20) / 26}>
          <path d="M0 0L18 0L18 24L0 24L0 0ZM4 6L14 6L14 13L4 13L4 6Z" {...stroke("#83543C")} />
        </Svg>
      );
  }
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
