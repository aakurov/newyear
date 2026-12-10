import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { CAPTCHA_HINTS, CAPTCHA_SETS, CAPTCHA_TILES } from "../../../shared/games";
import { sfxClick, sfxFail, sfxSuccess } from "../../lib/sfx";
import { CheckIcon } from "../../components/icons";
import { SkippyHint } from "./PhoneUi";
import { useCompactViewport } from "../../lib/hooks";

/**
 * Round 2 «Проверка на нейросеть»: a 3×4 captcha. Three clues, three things; the fourth tap is
 * refused, and a wrong triple resets the choice with a shake.
 */
export default function Round2Captcha({ state, onWin }: { state: GameState; onWin: () => void }) {
  const compact = useCompactViewport();
  const set = CAPTCHA_SETS[(state.puzzleSeed ?? 0) % CAPTCHA_SETS.length];
  const tiles = set.order.map((id) => CAPTCHA_TILES.find((t) => t.id === id)).filter((t): t is (typeof CAPTCHA_TILES)[number] => Boolean(t));
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [hint, setHint] = useState(CAPTCHA_HINTS.start);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The choice is read from a mirror, not from the render: two taps quicker than a frame
  // must still count as two different tiles.
  const pickedNow = useRef<string[]>([]);
  const apply = (next: string[]) => {
    pickedNow.current = next;
    setPicked(next);
  };
  const toggle = (id: string) => {
    if (error) return;
    sfxClick();
    const picked = pickedNow.current;
    if (picked.includes(id)) {
      const next = picked.filter((p) => p !== id);
      apply(next);
      setHint(next.length === 0 ? CAPTCHA_HINTS.start : CAPTCHA_HINTS.picked);
      return;
    }
    if (picked.length >= 3) {
      setShake(true);
      setHint(CAPTCHA_HINTS.full);
      window.setTimeout(() => setShake(false), 450);
      return;
    }
    const next = [...picked, id];
    apply(next);
    setHint(next.length === 3 ? CAPTCHA_HINTS.full : CAPTCHA_HINTS.picked);
  };

  const check = () => {
    const picked = pickedNow.current;
    if (error || picked.length !== 3) return;
    if (set.answer.every((a) => picked.includes(a))) {
      sfxSuccess();
      onWin();
      return;
    }
    // «Лишний предмет»: the whole choice is dropped, then the player tries again at once.
    setError(true);
    setHint(CAPTCHA_HINTS.wrong);
    sfxFail();
    timer.current = window.setTimeout(() => {
      apply([]);
      setError(false);
      setHint(CAPTCHA_HINTS.start);
    }, 1700);
  };

  const done = picked.length === 3;

  return (
    <>
      <div className={shake ? "anim-shake" : undefined}>
        <div className="rt" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "0 21px" }}>
          <h1 className="p-title-md" style={{ padding: 0, margin: 0 }}>
            Капча ФГИС ТП
          </h1>
          <span style={{ flex: "none", fontSize: 14, fontWeight: 800, color: "#245A3D" }}>Набор {(state.puzzleSeed ?? 0) % CAPTCHA_SETS.length + 1}</span>
        </div>
        <p className="p-sub-md" style={{ marginTop: 4.4 }}>
          {set.riddle}
        </p>
        <div className={`cap-count${error ? " cap-count-error" : ""}`} key={error ? "err" : "n"} aria-live="polite">
          <span className="anim-rise" style={{ display: "block" }}>
            {error ? "Лишний предмет. Выбор сброшен" : `Выбрано ${picked.length} из 3`}
          </span>
        </div>
        <div className={`cap-grid${error ? " anim-shake" : ""}`} style={error ? { transform: "translateX(-4px)" } : undefined}>
          {tiles.map((tile) => {
            const on = picked.includes(tile.id);
            return (
              <button type="button" key={tile.id} className={`cap-tile${on ? " cap-tile-on" : ""}`} aria-pressed={on} onClick={() => toggle(tile.id)}>
                <span className={`cap-ico${on ? " anim-pop" : ""}`}>
                  <img
                    src={`/assets/ui/${tile.icon}.webp`}
                    alt=""
                    draggable={false}
                    width={compact ? 38 : 46}
                    height={compact ? 38 : 46}
                    className="cap-sticker"
                  />
                </span>
                <span className="cap-label">{tile.label}</span>
                {on && (
                  <span className="cap-tick anim-pop">
                    <CheckIcon size={14} color="#245A3D" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div style={{ margin: "0 21px" }}>
        <button type="button" className="p-btn cap-action" disabled={!done || error} onClick={check}>
          Проверить три ответа
        </button>
      </div>
      <SkippyHint text={hint} />
    </>
  );
}
