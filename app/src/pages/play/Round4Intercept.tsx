import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { CHASE_TARGET } from "../../../shared/games";
import { sfxClick, sfxFail, sfxSuccess } from "../../lib/sfx";
import { SkippyHint } from "./PhoneUi";
import "./chase.css";

const ART = "/assets/chase/";
const LEG_MS = [5900, 4300, 3000];
const START = [0, 0.24, 0.47];

export default function Round4Intercept({ state, onResolve }: {
  state: GameState;
  onResolve: (result: "success" | "fail") => void;
}) {
  const [caught, setCaught] = useState(0);
  const [hit, setHit] = useState(false);
  const runner = useRef<HTMLButtonElement>(null);
  const track = useRef<SVGPathElement>(null);
  const game = useRef({ caught: 0, time: 0, stun: 0, done: false });
  const report = useRef(onResolve);
  report.current = onResolve;

  useEffect(() => {
    if (state.paused) return;
    let last = performance.now();
    let frame = 0;
    const path = track.current!;
    const length = path.getTotalLength();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = (now: number) => {
      const g = game.current;
      if (g.done) return;
      const dt = now - last;
      last = now;
      if (g.stun > 0) {
        g.stun = Math.max(0, g.stun - dt);
        if (!g.stun) setHit(false);
      } else {
        g.time += dt;
        const start = START[g.caught];
        const t = start + (1 - start) * Math.min(1, g.time / LEG_MS[g.caught]);
        const position = reducedMotion.matches ? Math.floor(t * 6) / 6 : t;
        const point = path.getPointAtLength(length * position);
        const button = runner.current!;
        button.style.left = point.x / 3.6 + "%";
        button.style.top = point.y / 2.6 + "%";
        button.style.setProperty("--face", path.getPointAtLength(Math.min(length, length * position + 1)).x < point.x ? "-1" : "1");
        if (t >= 1) {
          g.done = true;
          sfxFail();
          report.current("fail");
          return;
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
    setCaught(g.caught);
    setHit(true);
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

  return <>
    <h1 className="p-title-md rt">Перехват замечаний</h1>
    <div className="chase-board">
      <div className="chase-clients">
        <img src={ART+"client-woman.webp"} alt="" /><img src={ART+"client-man.webp"} alt="" />
        <div><b>Заказчики</b><small>Входящие замечания</small></div>
      </div>
      <div className="chase-track">
        <svg viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true">
          <defs><path ref={track} id="delivery-road" d="M 175 229 C 18 213 28 165 163 139 S 338 64 185 29" /></defs>
          <g fill="none" strokeLinecap="round"><use href="#delivery-road" stroke="#a4bcab" strokeWidth="31"/><use href="#delivery-road" stroke="#fff4dc" strokeWidth="28"/><use href="#delivery-road" stroke="#c8b68d" strokeWidth="2" strokeDasharray="8 9"/></g>
        </svg>
        <img className="chase-inbox" src={ART+"inbox.webp"} alt="Лоток заказчиков" />
        <button className="chase-runner" ref={runner} onClick={catchRunner} type="button" aria-label="Перехватить Муляжа">
          <img draggable={false} src={ART+"mulyazh-run.webp"} hidden={hit} alt="" />
          <img draggable={false} src={ART+"mulyazh-tapped.webp"} hidden={!hit} alt="" />
        </button>
      </div>
      <div className="chase-count" aria-live="polite"><img src={ART+"folder.webp"} alt=""/>Перехвачено <b>{caught} из {CHASE_TARGET}</b></div>
    </div>
    <SkippyHint text={["Нажимай на Муляжа, пока он не добежал до лотка!", "Одно замечание у нас. Лови его снова!", "Осталось одно! Муляж ускорился.", "Все замечания у команды!"][caught]} />
  </>;
}
