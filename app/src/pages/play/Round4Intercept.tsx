import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { SHEETS_INTERNAL, SHEETS_OUTGOING, SHEETS_TARGET, SHEETS_BATCH } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import { SkippyHint } from "./PhoneUi";
import { useCompactViewport } from "../../lib/hooks";

interface Sheet {
  id: number;
  lane: 0 | 1;
  kind: "out" | "in";
  title: string;
  /** Game time (seconds) the sheet starts falling */
  born: number;
  dur: number;
}

const START_Y = -66; // hidden above the field
const END_Y = 219; // the bottom edge of the lane: the tray takes it from here
const END_Y_COMPACT = 164.8; // the same edge on a shorter phone (the lane is 54 px shorter)
const OUT_MS = 4200;
const IN_MS = 3700;

/**
 * Round 4 «Перехват замечаний»: yellow sheets with remarks fall down two lanes towards the
 * customer's tray — tap them before they get there. Grey internal copies must be left alone:
 * a tap on one costs almost a second. Six intercepted sheets close the task.
 */
export default function Round4Intercept({ paused, onWin }: { state: GameState; paused: boolean; onWin: () => void }) {
  const compact = useCompactViewport();
  // read through a ref: the loop below is started once and must see the current value
  const endY = useRef(compact ? END_Y_COMPACT : END_Y);
  endY.current = compact ? END_Y_COMPACT : END_Y;
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [caught, setCaught] = useState(0);
  const [lock, setLock] = useState(false);
  const [hotNow, setHotNow] = useState(false);
  const [popId, setPopId] = useState<number | null>(null);
  const [hint, setHint] = useState("Лови желтые листы до лотка. Серые копии не трогай.");

  const sheetsRef = useRef<Sheet[]>(sheets);
  const els = useRef(new Map<number, HTMLButtonElement>());
  const clock = useRef(0);
  const last = useRef(0);
  const caughtRef = useRef(0);
  const lockUntil = useRef(0);
  const lockRef = useRef(false);
  const nextGrey = useRef(1.7);
  const greyLane = useRef<0 | 1>(1);
  const pausedRef = useRef(paused);
  const winRef = useRef(onWin);
  // Sheets already caught: a second tap (two fingers, a double tap) must not count twice.
  const gone = useRef(new Set<number>());
  // «Лоток мигает»: the tray blinks for a moment after a sheet got through. Kept on the game
  // clock, so a pause freezes the flash together with the sheets.
  const hot = useRef(false);
  const hotUntil = useRef(0);
  pausedRef.current = paused;
  winRef.current = onWin;

  const sync = () => setSheets([...sheetsRef.current]);
  const remove = (id: number) => {
    sheetsRef.current = sheetsRef.current.filter((s) => s.id !== id);
    els.current.delete(id);
    sync();
  };

  useEffect(() => {
    let id = 1;
    let raf = 0;
    const spawn = (lane: 0 | 1, kind: Sheet["kind"], born: number) => {
      const pool = kind === "out" ? SHEETS_OUTGOING : SHEETS_INTERNAL;
      const title = pool[Math.floor(Math.random() * pool.length)];
      sheetsRef.current.push({ id: id++, lane, kind, title, born, dur: kind === "out" ? OUT_MS : IN_MS });
      sync();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last.current) / 1000));
      last.current = now;
      // One clock drives everything: a pause (or a locked phone) simply stops it.
      if (!pausedRef.current && !document.hidden) {
        clock.current += dt;
        const t = clock.current;
        const flying = sheetsRef.current;

        // Yellow sheets travel in pairs, a pair per batch, until the player has six.
        if (!flying.some((s) => s.kind === "out") && caughtRef.current < SHEETS_TARGET) {
          spawn(0, "out", t + 0.35);
          spawn(1, "out", t + 1.3);
        }
        // A grey copy now and then, on the lane that is freer.
        if (t >= nextGrey.current && flying.filter((s) => s.kind === "in").length < 2 && caughtRef.current < SHEETS_TARGET) {
          greyLane.current = greyLane.current === 0 ? 1 : 0;
          spawn(greyLane.current, "in", t + 0.2);
          nextGrey.current = t + 2.4 + Math.random() * 0.9;
        }

        for (const s of [...sheetsRef.current]) {
          const p = (t - s.born) / (s.dur / 1000);
          if (p < 0) continue;
          if (p >= 1) {
            // It reached the tray: a yellow one is gone for good and another pair follows.
            if (s.kind === "out") {
              hot.current = true;
              hotUntil.current = t + 1.55;
              setHotNow(true);
              setHint("Лист ушел заказчику. Лови желтые раньше лотка.");
              sfxFail();
            }
            remove(s.id);
            continue;
          }
          const el = els.current.get(s.id);
          if (el) el.style.transform = `translateY(${START_Y + (endY.current - START_Y) * p}px)`;
        }

        if (lockRef.current && t >= lockUntil.current) {
          lockRef.current = false;
          setLock(false);
        }
        if (hot.current && t >= hotUntil.current) {
          hot.current = false;
          setHotNow(false);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    last.current = performance.now();
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (s: Sheet) => {
    const t = clock.current;
    if (t < s.born || lockRef.current) return;
    if (s.kind === "in") {
      // A grey copy is internal mail: touching it only costs time.
      lockUntil.current = t + 0.9;
      lockRef.current = true;
      setLock(true);
      setHint("Серые копии не трогай — только время теряешь.");
      sfxFail();
      return;
    }
    if (gone.current.has(s.id)) return;
    gone.current.add(s.id);
    caughtRef.current += 1;
    setCaught(caughtRef.current);
    setPopId(s.id);
    sfxClick();
    if (caughtRef.current === SHEETS_TARGET) {
      sfxSuccess();
      winRef.current();
    } else {
      setHint(`Поймал ${caughtRef.current}. Осталось ${SHEETS_TARGET - caughtRef.current} — не зевай!`);
    }
    window.setTimeout(() => remove(s.id), 240);
  };

  const batch = Math.min(3, Math.floor(caught / SHEETS_BATCH) + 1);

  return (
    <>
      <h1 className="p-title-md rt">Перехвати замечания</h1>
      <p className="p-sub-md" style={{ marginTop: 4.4 }}>{"Тапай по желтому листу до лотка.\nСерые копии пропускай."}</p>
      <div className={`cap-count cap-count-sheet${hotNow ? " cap-count-error" : ""}`} aria-live="polite">
        {/* the counter itself reports a sheet that got through: nothing has to cover the tray */}
        <span key={hotNow ? "miss" : `c${caught}`} className="anim-rise" style={{ display: "block" }}>
          {hotNow ? "Лист ушел заказчику" : `Поймано ${caught} из ${SHEETS_TARGET}`}
        </span>
        <em key={`b${batch}`} className="anim-rise">
          Пачка {batch}/3
        </em>
      </div>
      <div className={`sheet-field${lock ? " sheet-lock anim-shake" : ""}`}>
        <div className="sheet-lane" style={{ left: 9 }} />
        <div className="sheet-lane" style={{ left: 175 }} />
        <div className={`sheet-tray${hotNow ? " sheet-tray-hot" : ""}`} key={hotNow ? "hot" : "cool"}>
          <img src="/assets/ui/inbox_tray.webp" alt="" draggable={false} className="sheet-tray-ico" />
          Заказчику
        </div>
        {sheets.map((s) => (
          <button
            type="button"
            key={s.id}
            className={`sheet${s.kind === "in" ? " sheet-grey" : ""}${popId === s.id ? " sheet-caught" : ""}`}
            style={{ left: s.lane === 0 ? 12 : 178, transform: `translateY(${START_Y}px)`, opacity: s.kind === "in" ? 0.82 : 1 }}
            ref={(el) => {
              if (el) els.current.set(s.id, el);
              else els.current.delete(s.id);
            }}
            aria-label={s.kind === "out" ? `Замечание «${s.title}» — лови` : "Внутренняя копия — не трогай"}
            onClick={() => tap(s)}
          >
            {s.kind === "out" && <img src="/assets/ui/stamp_alert.webp" alt="" draggable={false} className="sheet-alert-ico" />}
            <b>{s.title}</b>
            {s.kind === "out" ? <i>! К ЗАКАЗЧИКУ</i> : <i>Внутреннее</i>}
          </button>
        ))}
        {lock && <div className="anim-toast" style={{ position: "absolute", left: "50%", top: 46, zIndex: 5, padding: "7px 14px", borderRadius: 12, background: "#FFE3DD", border: "1.5px solid #AF4148", color: "#AE2335", fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" }}>Серые копии не трогай!</div>}
      </div>
      <SkippyHint text={hint} />
    </>
  );
}
