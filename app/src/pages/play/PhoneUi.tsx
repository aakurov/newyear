import type { CSSProperties, ReactNode } from "react";
import { SKIPPY_ART } from "../../../shared/roster";
import { CheckIcon } from "../../components/icons";

/** Band colours of the phone screens in the mockup. */
export const HEADS = {
  lobby: { bg: "#E8F4E1", line: "#97C887", dot: "#235E46" },
  /** Round 4 plays inside a mail app: paper background, a green line on top (`.p-head-mail`). */
  round: ["#DFF2FC|#8AC3E9", "#DFF0E1|#8FCF9F", "#E2E6F7|#A9B4E8", "#DFF0E1|#8FCF9F"],
  done: { bg: "#E0F4E5", line: "#7ABF94", dot: "#266044" },
  fail: { bg: "#FFE8DA", line: "#FFE8DA", dot: "#8B453F" },
  win: { bg: "#E8F5D8", line: "#E8F5D8", dot: "#266548" }
} as const;

export function PhoneHead({
  bg,
  line,
  dot,
  title,
  titleStyle,
  right,
  rightStyle,
  className,
  children
}: {
  bg: string;
  line?: string;
  dot?: string;
  title: ReactNode;
  titleStyle?: CSSProperties;
  right?: ReactNode;
  rightStyle?: CSSProperties;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header className={`p-head${className ? ` ${className}` : ""}`} style={{ background: bg }}>
      <div className="p-head-row">
        {dot && <span className="p-dot" style={{ background: dot }} />}
        <span className="p-head-title" style={titleStyle}>
          {title}
        </span>
        {right !== undefined && (
          <span className="p-head-right" style={rightStyle}>
            {right}
          </span>
        )}
        {children}
      </div>
      {line && line !== bg && <span className="p-head-line" style={{ background: line }} />}
    </header>
  );
}

/** Ink of each round header: the round number, then the countdown (red for the last five seconds). */
const ROUND_INK = ["#1E3650|#215CC2", "#1F6B4A|#1F6B4A", "#2F3F6E|#3B4C96", "#233C53|#1F6B4A"];

/** Round header: «Раунд N из 4» on the left, the countdown on the right. Round 4 is the mockup's mail app «ФГИС ТП / Исходящие». */
export function RoundHead({ round, left, paused }: { round: number; left: number; paused: boolean }) {
  const [bg, line] = HEADS.round[round - 1].split("|");
  const [titleInk, timerInk] = ROUND_INK[round - 1].split("|");
  const urgent = !paused && left <= 5 && left > 0;
  const secs = Math.max(0, left);
  const mail = round === 4;
  return (
    <PhoneHead
      className={mail ? "p-head-mail" : undefined}
      bg={mail ? "#FFFBEC" : bg}
      line={mail ? undefined : line}
      title={
        mail ? (
          <>
            <b>ФГИС ТП</b> <i>/</i> Исходящие
          </>
        ) : (
          `Раунд ${round} из 4`
        )
      }
      // the mail title gives a little on the narrowest phones instead of ending in an ellipsis
      titleStyle={{ fontSize: mail ? "clamp(13.5px, 4.1vw, 16px)" : round === 1 ? 17 : 16, fontWeight: mail ? 600 : 800, color: titleInk }}
      right={<span className={urgent ? "anim-urgent" : undefined}>{paused ? "пауза" : `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`}</span>}
      rightStyle={{ fontSize: mail ? 27 : round === 1 ? 33 : 32, fontWeight: 800, color: paused ? "#466174" : urgent ? "#AE2335" : timerInk, display: "inline-block" }}
    />
  );
}

/** The player's place in the round: in the trap (play to get out) or rescuing the colleagues. */
export function RolePill({ trapped, text }: { trapped: boolean; text: string }) {
  return <div className={`p-pill${trapped ? " p-pill-trap" : ""}`}>{text}</div>;
}

/** Skippy's hint above the bottom edge; the text rises in whenever it changes. */
export function SkippyHint({ text }: { text: string }) {
  return (
    <div className="p-skippy" aria-live="polite">
      <span className="p-skippy-pad">
        <img src={SKIPPY_ART} alt="" draggable={false} />
      </span>
      <div className="p-skippy-text">
        <b>Скиппи</b>
        <div key={text} className="anim-rise">
          {text}
        </div>
      </div>
    </div>
  );
}

/** Illustrated band with the player's own figure standing in it. */
export function Illus({
  bg,
  characterId,
  pose,
  short = false,
  check = false,
  src
}: {
  bg: string;
  characterId?: string;
  pose?: "idle" | "panic" | "victory";
  short?: boolean;
  check?: boolean;
  /** Any other cut-out to stand in the scene (Mr. Mulyazh on the «watch the TV» screen) */
  src?: string;
}) {
  const figure = src ?? (characterId && pose ? `/assets/sprites/phone/${characterId}_${pose}.webp` : null);
  const sharpVictory = !src && characterId && pose === "victory" ? `/assets/sprites/${characterId}_victory.webp 2x` : undefined;
  return (
    <div className={`p-illus${short ? " p-illus-short" : ""}`} style={{ backgroundImage: `url("/assets/bg/phone/${bg}.webp")` }}>
      {figure && <img src={figure} srcSet={sharpVictory} alt="" draggable={false} className={`p-figure${short ? " p-figure-short" : ""}`} />}
      {check && (
        <span className="p-check anim-pop">
          <CheckIcon size={26} />
        </span>
      )}
    </div>
  );
}

/** Big one-hand button. */
export function PhoneBtn({
  children,
  className = "",
  onClick,
  disabled,
  style,
  href
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  style?: CSSProperties;
  href?: string;
}) {
  const cls = `p-btn ${className}`;
  if (href) {
    return (
      <a href={href} className={cls} style={style}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} disabled={disabled} style={style}>
      {children}
    </button>
  );
}

/** «Восстанавливаем связь»: covers the whole screen while the socket is down; the game underneath keeps its state. */
export function ConnectionScreen() {
  return (
    <div className="p-overlay anim-toast" role="alert" aria-live="assertive">
      <div className="phone">
        <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right="Переподключение" rightStyle={{ color: "#78521A" }} />
        <div className="p-body">
          <h1 className="p-title">{"Восстанавливаем\nсвязь"}</h1>
          <p className="p-sub">Оставь эту вкладку открытой. Твое место в команде сохранено.</p>
          <div className="p-bottom">
            <div className="p-btn p-btn-white p-btn-r12" style={{ color: "#415C71" }} aria-hidden="true">
              <span className="anim-blink">Подключаемся…</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The host paused the round: the timer and every animation on the phone stand still. */
export function PauseOverlay() {
  return (
    <div className="p-pause anim-toast" role="status">
      <div className="p-pause-card">
        <b>ПАУЗА</b>
        <span>Ведущий остановил таймер</span>
      </div>
    </div>
  );
}
