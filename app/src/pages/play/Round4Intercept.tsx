import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { CHASE_HINTS, CHASE_TARGET } from "../../../shared/games";
import { sfxClick, sfxFail, sfxSuccess } from "../../lib/sfx";
import { SkippyHint } from "./PhoneUi";
import "./chase.css";

const ART = "/assets/chase/";
const LEG_MS = [5300, 3900, 2700];
const TRAY = { x: 185, y: 48 };
const TRACK_WIDTH = 360;
const TRACK_HEIGHT = 260;
/** From this point of a leg on, Skippy warns that the tray is near. */
const DANGER_T = 0.78;
/** How long «Доставлено» stays on the board before the result screen takes over. */
const DELIVERED_HOLD_MS = 1500;

/**
 * Round 4 «Перехват замечаний»: Mr. Mulyazh runs along the road to the clients' tray. Every tap
 * makes him stumble and drop a remark (he runs faster after each one); three taps win the round.
 * If he reaches the tray, this player gets nothing and the others play on.
 */
export default function Round4Intercept({ state, onResolve }: {
  state: GameState;
  onResolve: (result: "success" | "fail") => void;
}) {
  const [caught, setCaught] = useState(0);
  const [hit, setHit] = useState(false);
  const [danger, setDanger] = useState(false);
  const [delivered, setDelivered] = useState(false);
  /** Number of the last catch: re-keyed, so the «+1 перехват» badge plays again on every one. */
  const [badge, setBadge] = useState(0);
  const runner = useRef<HTMLButtonElement>(null);
  const track = useRef<SVGPathElement>(null);
  const game = useRef({ caught: 0, time: 0, stun: 0, hold: 0, done: false, danger: false });
  const report = useRef(onResolve);
  report.current = onResolve;
  const pointerAt = useRef(0);

  useEffect(() => {
    if (state.paused) return;
    let last = performance.now();
    let frame = 0;
    const path = track.current!;
    const length = path.getTotalLength();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const placeRunner = (progress: number) => {
      const position = reducedMotion.matches ? Math.floor(progress * 6) / 6 : progress;
      const distance = length * position;
      const point = path.getPointAtLength(distance);
      const button = runner.current!;
      button.style.left = point.x / TRACK_WIDTH * 100 + "%";
      button.style.top = point.y / TRACK_HEIGHT * 100 + "%";
      const next = path.getPointAtLength(Math.min(length, distance + 1));
      button.style.setProperty("--face", next.x < point.x ? "-1" : "1");
    };
    const update = (now: number) => {
      const g = game.current;
      // A frozen tab (a locked phone) must not swallow a whole leg in one frame.
      const dt = Math.min(250, Math.max(0, now - last));
      last = now;
      if (g.hold > 0) {
        g.hold -= dt;
        if (g.hold <= 0) {
          report.current("fail");
          return;
        }
      } else if (g.stun > 0) {
        g.stun = Math.max(0, g.stun - dt);
        if (!g.stun) {
          placeRunner(0);
          setHit(false);
        }
      } else if (!g.done) {
        g.time += dt;
        const t = Math.min(1, g.time / LEG_MS[g.caught]);
        placeRunner(t);
        if (t >= 1) {
          // He is at the tray: the board says so, the remarks are gone.
          g.done = true;
          g.hold = DELIVERED_HOLD_MS;
          setDelivered(true);
          sfxFail();
        } else if (t > DANGER_T && !g.danger) {
          g.danger = true;
          setDanger(true);
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [state.paused]);

  function catchRunner() {
    const g = game.current;
    if (state.paused || g.done || g.stun > 0 || g.time < 200) return;
    g.caught++;
    g.danger = false;
    setCaught(g.caught);
    setHit(true);
    setDanger(false);
    setBadge(g.caught);
    if (g.caught === CHASE_TARGET) {
      g.done = true;
      sfxSuccess();
      report.current("success");
    } else {
      g.time = 0;
      g.stun = 550;
      sfxClick();
    }
  }

  const skippy = delivered ? CHASE_HINTS.delivered : caught >= CHASE_TARGET ? CHASE_HINTS.all : danger ? CHASE_HINTS.danger : CHASE_HINTS.legs[caught];

  return (
    <>
      <h1 className="p-title-md rt">Перехват замечаний</h1>
      <p className="p-sub-md">Раунд 4 из 4</p>
      <div className="chase-board">
        <div className="chase-clients">
          <img src={ART + "client-woman.webp"} alt="" draggable={false} />
          <img src={ART + "client-man.webp"} alt="" draggable={false} />
          <div>
            <b>Заказчики</b>
            <small>Входящие замечания</small>
          </div>
        </div>
        <div className="chase-track">
          <svg viewBox={`0 0 ${TRACK_WIDTH} ${TRACK_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <path ref={track} id="delivery-road" d={`M 175 229 C 18 213 28 165 163 139 C 341 113 338 86 ${TRAY.x} ${TRAY.y}`} />
            </defs>
            <g fill="none" strokeLinecap="round">
              <use href="#delivery-road" stroke="#a4bcab" strokeWidth="31" />
              <use href="#delivery-road" stroke="#fff4dc" strokeWidth="28" />
              <use href="#delivery-road" stroke="#c8b68d" strokeWidth="2" strokeDasharray="8 9" />
            </g>
          </svg>
          <img className="chase-inbox" src={ART + "inbox.webp"} alt="Лоток заказчиков" draggable={false} style={{ left: `${TRAY.x / TRACK_WIDTH * 100}%`, top: `${TRAY.y / TRACK_HEIGHT * 100}%` }} />
          {badge > 0 && (
            <span key={badge} className="chase-badge" aria-hidden="true">
              +1 перехват
            </span>
          )}
          <button
            className="chase-runner"
            ref={runner}
            type="button"
            aria-label="Перехватить Муляжа"
            // A tap counts the moment the finger lands: the target is moving, and a click would wait for the finger to lift.
            onPointerDown={() => {
              pointerAt.current = performance.now();
              catchRunner();
            }}
            // Keyboards and screen readers activate by click only; the click that follows a pointer is skipped.
            onClick={() => {
              if (performance.now() - pointerAt.current > 700) catchRunner();
            }}
          >
            <img draggable={false} src={ART + "mulyazh-run.webp"} hidden={hit} alt="" />
            <img draggable={false} src={ART + "mulyazh-tapped.webp"} hidden={!hit} alt="" />
          </button>
        </div>
        <div className="chase-count" aria-live="polite">
          <img src={ART + "folder.webp"} alt="" draggable={false} />
          {delivered ? (
            <>
              Статус <b className="chase-delivered">Доставлено</b>
            </>
          ) : (
            <>
              Перехвачено <b>{caught} из {CHASE_TARGET}</b>
            </>
          )}
        </div>
      </div>
      <div className="chase-progress" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < caught && !delivered ? "chase-segment-on" : undefined} />
        ))}
      </div>
      <SkippyHint text={skippy} />
    </>
  );
}
