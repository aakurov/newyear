import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { GameState } from "../../../shared/types";
import { CUTTERS_CABLE, CUTTERS_PORT, PATCH_CABLES, PATCH_HINTS, PATCH_PORTS, REACTION_MS, type Cable } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import { CheckIcon, LockIcon } from "../../components/icons";
import { SkippyHint } from "./PhoneUi";
import { useMediaQuery, useReactionWindow } from "../../lib/hooks";

const CABLE_Y = [31.2, 91.6, 152.1, 212.5]; // top of each cable button inside the panel
const PORT_Y = [27.96, 73.06, 118.16, 163.26, 208.36, 253.46]; // top of each port
const CABLE_H = 43.29;
const PORT_H = 41.49;
const PANEL_H = 312.97;
const X1 = 103; // centre of a cable's plug
const X2 = 314; // centre of a port's contact
/** On a shorter phone the panel keeps its width and loses height: every vertical size of it is multiplied by this. */
const ROOMY_K = 0.8; // 660–779 px tall
const COMPACT_K = 0.72; // 641–659 px
const SHORT_K = 0.68; // the smallest phones, 640 px and less
/** The yellow «Защелкнуть A1» takes the place of the spare port under A1. */
const LATCH_SLOT = 1;

/**
 * Round 3 «Подключи серверы»: plug four cables into the right ports of a six-port patch panel by the
 * scheme on top (tap a cable, then a port), power up, and start production. The moment the API cable
 * is in, Mr. Mulyazh brings the cutters: latch port A1 within 2.6 seconds or that one cable comes out.
 */
export default function Round3Patch({ state, onWin }: { state: GameState; onWin: () => void }) {
  // The panel is as tall as the screen has room for (the mini-game below it needs about 420 px).
  const short = useMediaQuery("(max-height: 640px)");
  const tall = useMediaQuery("(min-height: 780px)");
  const roomy = useMediaQuery("(min-height: 660px) and (max-height: 779px)");
  const k = short ? SHORT_K : tall ? 1 : roomy ? ROOMY_K : COMPACT_K;
  const cableCy = (i: number) => (CABLE_Y[i] + CABLE_H / 2) * k;
  const portCy = (i: number) => (PORT_Y[i] + PORT_H / 2) * k;
  const [selected, setSelected] = useState<string | null>(null);
  const [wired, setWired] = useState<Record<string, string>>({}); // cable id -> port
  /** The port whose latch is closed (the cable in it can no longer be cut). */
  const [latched, setLatched] = useState<string | null>(null);
  const [cutters, setCutters] = useState(false);
  /** Mr. Mulyazh comes with the cutters once a round. */
  const [snipped, setSnipped] = useState(false);
  const [wrongPort, setWrongPort] = useState<string | null>(null);
  const [power, setPower] = useState(false);
  const [passed, setPassed] = useState(false);
  const [hint, setHint] = useState(PATCH_HINTS.first);
  const timer = useRef<number | undefined>(undefined);
  const cuttersNow = useRef(cutters);
  cuttersNow.current = cutters;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const doneCount = Object.keys(wired).length;

  /** Skippy names the next cable of the scheme, or the power button once all four are in. */
  const nextHint = (map: Record<string, string>) => {
    const rest = PATCH_CABLES.filter((c) => !map[c.id]);
    return rest.length ? PATCH_HINTS.next(rest[0].label, rest[0].port) : PATCH_HINTS.all;
  };

  const pickCable = (id: string) => {
    if (cuttersNow.current || wired[id]) return;
    sfxClick();
    setSelected(id);
    setHint(PATCH_HINTS.took(PATCH_CABLES.find((c) => c.id === id)!.label));
  };

  const plug = (cable: Cable, port: string) => {
    const next = { ...wired, [cable.id]: port };
    setWired(next);
    setSelected(null);
    sfxPop();
    // The API cable is in — Mr. Mulyazh reaches for it with the cutters (once a round).
    if (cable.id === CUTTERS_CABLE && !snipped) {
      setSnipped(true);
      setCutters(true);
      setHint(PATCH_HINTS.cutters);
      sfxFail();
      return;
    }
    setHint(nextHint(next));
  };

  const pickPort = (port: string) => {
    if (!selected) return;
    const cable = PATCH_CABLES.find((c) => c.id === selected)!;
    if (Object.values(wired).includes(port)) return;
    if (cable.port === port) {
      plug(cable, port);
      return;
    }
    // A wrong port costs a shake and nothing else: the scheme stays as it is.
    sfxFail();
    setWrongPort(port);
    setHint(PATCH_HINTS.wrong);
    timer.current = window.setTimeout(() => setWrongPort(null), 900);
  };

  const bar = useReactionWindow(cutters, state.paused, REACTION_MS, () => {
    // The cutters closed: only the API cable comes out, and it can go right back in.
    setCutters(false);
    setWired((map) => {
      const next = { ...map };
      delete next[CUTTERS_CABLE];
      return next;
    });
    setHint(PATCH_HINTS.cut);
    sfxFail();
  });

  /** «Защелкнуть A1» — the button, or the port itself. */
  const latch = () => {
    if (!cuttersNow.current) return;
    sfxPop();
    setCutters(false);
    setLatched(CUTTERS_PORT);
    setHint(PATCH_HINTS.latched(nextHint(wired)));
  };

  const main = () => {
    if (doneCount < 4) return;
    if (!power) {
      setPower(true);
      setHint(PATCH_HINTS.power);
      sfxPop();
      return;
    }
    sfxSuccess();
    setPassed(true);
    setHint(PATCH_HINTS.launched);
    onWin();
  };

  const ready = doneCount === 4;

  return (
    <>
      <h1 className="p-title-md rt">Подключи серверы</h1>
      <p className="p-sub-md patch-sub">Соедини кабели по схеме.</p>

      <div className="patch-scheme" style={{ marginTop: 13 }}>
        <b>Схема подключения</b>
        <div className="patch-pairs">
          {PATCH_CABLES.map((c) => (
            <span key={c.id} className={`patch-pair${wired[c.id] ? " patch-pair-on" : ""}`}>
              <CheckIcon size={12} color="#245A3D" />
              {c.label} → {c.port}
            </span>
          ))}
        </div>
      </div>

      <div className="patch-panel" style={{ "--pk": k } as CSSProperties}>
        <b className="patch-cables">
          <img src="/assets/ui/server_plug.webp" alt="" draggable={false} className="patch-head-ico" />
          Кабели
        </b>
        <b className="patch-ports">Порты</b>

        {/* the wires, drawn from the plug to the contact */}
        {/* x follows the panel's width (the pills take their share of it too), y stays in pixels */}
        <svg className="patch-wires" viewBox={`0 0 346 ${PANEL_H * k}`} preserveAspectRatio="none" aria-hidden="true">
          {PATCH_CABLES.filter((c) => wired[c.id]).map((c) => {
            const y1 = cableCy(PATCH_CABLES.indexOf(c));
            const y2 = portCy(PATCH_PORTS.indexOf(wired[c.id]));
            const d = `M${X1} ${y1}C${X1 + 70} ${y1},${X2 - 70} ${y2},${X2} ${y2}`;
            return (
              <g key={c.id} className="anim-wire">
                <path d={d} fill="none" stroke={c.color} strokeWidth={6} strokeLinecap="round" />
              </g>
            );
          })}
        </svg>

        {PATCH_CABLES.map((c, i) => {
          const isDone = Boolean(wired[c.id]);
          const isSel = selected === c.id;
          return (
            <button
              type="button"
              key={c.id}
              className={`patch-cable${isDone ? " patch-done" : ""}${isSel ? " patch-cable-on" : ""}`}
              style={{ top: CABLE_Y[i] * k, ...(isSel ? { boxShadow: `0 0 0 3px ${c.color}40, 0 2px 0 ${c.color}` } : {}) }}
              aria-pressed={isSel}
              disabled={isDone || cutters}
              onClick={() => pickCable(c.id)}
            >
              {c.label}
              <span className="patch-dot" style={{ background: c.color }} />
            </button>
          );
        })}
        {PATCH_PORTS.map((port, i) => {
          const owner = PATCH_CABLES.find((c) => wired[c.id] === port);
          // While the cutters are out, port A1 itself is a way to save the cable.
          const isTarget = cutters && port === CUTTERS_PORT;
          if (cutters && i === LATCH_SLOT) return null;
          return (
            <button
              type="button"
              key={port}
              className={`patch-port${owner ? " patch-done" : ""}${wrongPort === port ? " patch-wrong" : ""}${isTarget ? " anim-urgent" : ""}`}
              style={{ top: PORT_Y[i] * k }}
              onClick={() => (isTarget ? latch() : pickPort(port))}
              disabled={isTarget ? false : !selected || cutters || Boolean(owner)}
            >
              {port}
              <span className="patch-contact" style={owner ? { background: owner.color } : undefined} />
              {latched === port && (
                <span className="patch-lock anim-pop" aria-label="Порт защелкнут">
                  <LockIcon size={12} color="#245A3D" />
                </span>
              )}
            </button>
          );
        })}

        {cutters && (
          <>
            <div className="patch-mulyazh anim-pop">
              <img src="/assets/rounds/mulyazh-cutters.webp" alt="" draggable={false} className="anim-ring" />
            </div>
            <button
              type="button"
              className="patch-latch anim-pop"
              style={{ top: PORT_Y[LATCH_SLOT] * k, height: PORT_H * k, transformOrigin: "left center" }}
              onClick={latch}
            >
              {/* how much of the 2.6 seconds is left */}
              <span ref={bar} className="fx-window" aria-hidden="true" />
              Защелкнуть A1
            </button>
          </>
        )}
      </div>

      <div style={{ margin: "0 22px" }}>
        {passed ? (
          <div className="p-passed anim-pop" role="status">
            <CheckIcon size={20} color="#1F6B4A" />
            Прод работает
          </div>
        ) : (
          <button type="button" className={`p-btn patch-action${ready ? " patch-action-ready" : ""}`} disabled={!ready} onClick={main}>
            <img src="/assets/ui/power_bolt.webp" alt="" draggable={false} className="patch-btn-ico" />
            {power ? "Запустить прод" : "Подать питание"}
          </button>
        )}
      </div>
      <SkippyHint text={hint} />
    </>
  );
}
