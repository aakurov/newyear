import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { CAPTCHA_CLUE, CAPTCHA_HINTS, CAPTCHA_STICKER_CARD, CAPTCHA_TILES, CAPTCHA_VALID_PAIRS } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import { CheckIcon } from "../../components/icons";
import { SkippyHint } from "./PhoneUi";
import { useCompactViewport } from "../../lib/hooks";

/** How long the red line «Неверная пара» stays above the grid (the cards are free again at once). */
const WRONG_MS = 1600;

/**
 * Round 2 «Капча ФГИС ТП»: six cards, two of them keep production up. The moment two are chosen
 * Mr. Mulyazh covers the plantain with a mustache sticker (once a round) — tap it to peel it. A wrong
 * pair is dropped right on the grid; the round timer keeps running.
 */
export default function Round2Captcha({ onWin }: { state: GameState; onWin: () => void }) {
  const compact = useCompactViewport();
  const [picked, setPicked] = useState<string[]>([]);
  /** Mr. Mulyazh's mustache sticker lies on the clients card. */
  const [sticker, setSticker] = useState(false);
  const [stuck, setStuck] = useState(false);
  /** The check is passed: the green line replaces the button until the result screen takes over. */
  const [passed, setPassed] = useState(false);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [hint, setHint] = useState(CAPTCHA_HINTS.start);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // The choice is read from a mirror, not from the render: two taps quicker than a frame
  // must still count as two different tiles.
  const pickedNow = useRef<string[]>([]);
  const apply = (next: string[]) => {
    pickedNow.current = next;
    setPicked(next);
  };

  const toggle = (id: string) => {
    const current = pickedNow.current;
    if (passed) return;
    if (id === CAPTCHA_STICKER_CARD && sticker) {
      // The sticker comes off; the choice underneath stays as it was.
      sfxPop();
      setSticker(false);
      setHint(CAPTCHA_HINTS.ready);
      return;
    }
    sfxClick();
    setError(false);
    if (current.includes(id)) {
      const next = current.filter((p) => p !== id);
      apply(next);
      setHint(next.length === 0 ? CAPTCHA_HINTS.start : CAPTCHA_HINTS.one);
      return;
    }
    if (current.length >= 2) {
      setShake(true);
      setHint(CAPTCHA_HINTS.full);
      later(() => setShake(false), 450);
      return;
    }
    const next = [...current, id];
    apply(next);
    if (next.length < 2) {
      setHint(CAPTCHA_HINTS.one);
      return;
    }
    // Two cards chosen: Mr. Mulyazh covers the plantain once per round.
    if (!stuck) {
      setStuck(true);
      setSticker(true);
      sfxFail();
      setHint(CAPTCHA_HINTS.sticker);
      return;
    }
    setHint(CAPTCHA_HINTS.both);
  };

  const check = () => {
    const current = pickedNow.current;
    if (passed || sticker || current.length !== 2) return;
    if (CAPTCHA_VALID_PAIRS.some((pair) => pair.every((id) => current.includes(id)))) {
      sfxSuccess();
      setPassed(true);
      setHint(CAPTCHA_HINTS.passed);
      onWin();
      return;
    }
    // Not the pair: the cards turn cream at once and the grid shakes; nothing else is lost.
    setError(true);
    setShake(true);
    setHint(CAPTCHA_HINTS.wrong);
    sfxFail();
    apply([]);
    later(() => setShake(false), 450);
    later(() => setError(false), WRONG_MS);
  };

  const ready = picked.length === 2 && !sticker;

  return (
    <>
      <h1 className="p-title-md rt">Капча ФГИС ТП</h1>
      <p className="p-sub-md">
        На чем держится прод ФГИС ТП?<br />
        <strong>{CAPTCHA_CLUE}</strong>
      </p>

      <div className={`cap-count${error ? " cap-count-error" : ""}`} key={error ? "err" : `n${picked.length}`} aria-live="polite">
        <span className="anim-rise" style={{ display: "block" }}>
          {error ? "Неверная пара. Выбор сброшен" : `Выбрано ${picked.length} из 2`}
        </span>
      </div>
      <div className={`cap-grid${shake ? " anim-shake" : ""}`}>
        {CAPTCHA_TILES.map((tile) => {
          const on = picked.includes(tile.id);
          const covered = sticker && tile.id === CAPTCHA_STICKER_CARD;
          return (
            <button
              type="button"
              key={tile.id}
              className={`cap-tile${on ? " cap-tile-on" : ""}${covered ? " cap-tile-sticker" : ""}`}
              aria-pressed={on}
              aria-label={covered ? "Наклейка Муляжа с усами — тапни, чтобы снять" : tile.label}
              onClick={() => toggle(tile.id)}
            >
              {covered ? (
                <div className="anim-drop" style={{ position: "absolute", inset: 0, borderRadius: "inherit", overflow: "hidden" }}>
                  <img className="cap-cover" src="/assets/rounds/mulyazh-sticker.webp" alt="" draggable={false} />
                  <span className="cap-cover-tag">Наклейка</span>
                </div>
              ) : (
                <>
                  <span className="cap-ico">
                    <img src={tile.src} alt="" draggable={false} width={compact ? 52 : 66} height={compact ? 52 : 66} className="cap-ico-img" />
                  </span>
                  <span className="cap-label">{tile.label}</span>
                  {on && (
                    <span className="cap-tick anim-pop">
                      <CheckIcon size={14} color="#245A3D" />
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ margin: "0 22px" }}>
        {passed ? (
          <div className="p-passed anim-pop" role="status">
            <CheckIcon size={20} color="#1F6B4A" />
            Капча пройдена
          </div>
        ) : (
          <button type="button" className={`p-btn cap-action${ready ? " cap-action-ready" : ""}`} disabled={!ready} onClick={check}>
            Проверить два ответа
          </button>
        )}
      </div>
      <SkippyHint text={hint} />
    </>
  );
}
