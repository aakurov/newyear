import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { GameState } from "../../../shared/types";
import { PATCH_CABLES, PATCH_PORTS } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import { SkippyHint } from "./PhoneUi";
import { useCompactViewport } from "../../lib/hooks";

const CABLE_Y = [31.2, 91.6, 152.1, 212.5]; // top of each cable button inside the panel
const PORT_Y = [27.96, 73.06, 118.16, 163.26, 208.36, 253.46]; // top of each port
const CABLE_H = 43.29;
const PORT_H = 41.49;
const PANEL_H = 312.97;
const X1 = 104.5; // centre of a cable's plug
const X2 = 310.5; // centre of a port's contact
/** On a shorter phone the panel keeps its width and loses height: every vertical size of it is multiplied by this. */
const COMPACT_K = 0.72;

/**
 * Round 3 «Прод не запускается»: plug four cables into the right ports of a six-port patch panel
 * by the scheme on top (tap a cable, then a port), power up, and start production.
 */
export default function Round3Patch({ onWin }: { state: GameState; onWin: () => void }) {
  const k = useCompactViewport() ? COMPACT_K : 1;
  const cableCy = (i: number) => (CABLE_Y[i] + CABLE_H / 2) * k;
  const portCy = (i: number) => (PORT_Y[i] + PORT_H / 2) * k;
  const [selected, setSelected] = useState<string | null>(null);
  const [wired, setWired] = useState<Record<string, string>>({}); // cable id -> port
  const [wrongPort, setWrongPort] = useState<string | null>(null);
  const [power, setPower] = useState(false);
  const [hint, setHint] = useState('Возьми кабель «БД». Два порта лишние.');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const doneCount = Object.keys(wired).length;

  const pickCable = (id: string) => {
    if (wired[id]) return;
    sfxClick();
    setSelected(id);
    const cable = PATCH_CABLES.find((c) => c.id === id)!;
    setHint(`Найди порт для «${cable.label}» по схеме.`);
  };

  const pickPort = (port: string) => {
    if (!selected) return;
    const cable = PATCH_CABLES.find((c) => c.id === selected)!;
    if (Object.values(wired).includes(port)) return;
    if (cable.port === port) {
      sfxPop();
      const next = { ...wired, [cable.id]: port };
      setWired(next);
      setSelected(null);
      const rest = PATCH_CABLES.filter((c) => !next[c.id]);
      setHint(rest.length ? `Возьми кабель «${rest[0].label}». Два порта лишние.` : "Подай питание и только потом запускай.");
    } else {
      sfxFail();
      setWrongPort(port);
      setHint("Не тот порт. Сверь код по схеме.");
      timer.current = window.setTimeout(() => setWrongPort(null), 900);
    }
  };

  const main = () => {
    if (doneCount < 4) return;
    if (!power) {
      setPower(true);
      setHint("Питание есть. Запускай прод!");
      sfxPop();
      return;
    }
    sfxSuccess();
    onWin();
  };

  const mainLabel = doneCount === 4 && !power ? "Подать питание" : "Запустить прод";
  const ready = doneCount === 4;

  return (
    <>
      <h1 className="p-title-md rt">Подключи серверы</h1>
      <p className="p-sub-md" style={{ marginTop: 4.4 }}>
        Тап по кабелю → тап по порту.
      </p>

      <div className="patch-scheme" style={{ marginTop: 16.2 }}>
        <b>Схема подключения</b>
        <div className="patch-pairs">
          {PATCH_CABLES.map((c) => (
            <span key={c.id} className={`patch-pair${wired[c.id] ? " patch-pair-on" : ""}`}>
              {wired[c.id] ? "✓ " : ""}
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
        <b className="patch-ports">Патч-панель</b>

        {/* the wires, drawn from the plug to the contact */}
        <svg className="patch-wires" viewBox={`0 0 346 ${PANEL_H * k}`} width="346" height={PANEL_H * k}>
          {PATCH_CABLES.filter((c) => wired[c.id]).map((c) => {
            const y1 = cableCy(PATCH_CABLES.indexOf(c));
            const y2 = portCy(PATCH_PORTS.indexOf(wired[c.id]));
            const d = `M${X1} ${y1}C${X1 + 70} ${y1},${X2 - 70} ${y2},${X2} ${y2}`;
            return (
              <g key={c.id} className="anim-wire">
                <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
                <path d={d} fill="none" stroke={c.color} strokeWidth={5.5} strokeLinecap="round" />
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
              style={{ top: CABLE_Y[i] * k, ...(isSel ? { borderColor: c.color } : {}) }}
              aria-pressed={isSel}
              disabled={isDone}
              onClick={() => pickCable(c.id)}
            >
              {c.label}
              <span className="patch-dot" style={{ background: c.color }} />
            </button>
          );
        })}
        {PATCH_PORTS.map((port, i) => {
          const owner = PATCH_CABLES.find((c) => wired[c.id] === port);
          return (
            <button
              type="button"
              key={port}
              className={`patch-port${owner ? " patch-done" : ""}${wrongPort === port ? " patch-wrong" : ""}`}
              style={{ top: PORT_Y[i] * k }}
              onClick={() => pickPort(port)}
              disabled={!selected || Boolean(owner)}
            >
              {port}
              <span className="patch-contact" style={owner ? { background: owner.color } : undefined} />
            </button>
          );
        })}
      </div>

      <div className={`patch-status${wrongPort ? " patch-status-wrong" : ""}`} aria-live="polite">
        <span key={wrongPort ? "w" : `${doneCount}-${power}`} className="anim-rise" style={{ display: "block" }}>
          {wrongPort ? "Порт не подходит" : `Кабели ${doneCount}/4 · питание ${power ? "вкл." : "выкл."}`}
        </span>
      </div>

      <div style={{ margin: "0 22px" }}>
        <button type="button" className={`p-btn patch-action${ready ? (power ? " patch-action-go" : " patch-action-ready") : ""}`} disabled={!ready} onClick={main}>
          <img src="/assets/ui/power_bolt.webp" alt="" draggable={false} className="patch-btn-ico" />
          {mainLabel}
        </button>
      </div>
      <SkippyHint text={hint} />
    </>
  );
}
