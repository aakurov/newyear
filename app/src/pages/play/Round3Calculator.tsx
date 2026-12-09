import { useRef, useState } from "react";
import type { RoundResult } from "../../../shared/types";
import { socket } from "../../lib/socket";
import { sfxFail, sfxPop, sfxSiren, sfxSuccess } from "../../lib/sfx";
import type { GameProps } from "./Round1Invites";

interface Props extends GameProps {
  timerLeft: number;
  timerTotal: number;
}

/** Round 3 — «Проклятый Калькулятор Деплоя»: reach exactly 13 before DROP DATABASE. */
export default function Round3Calculator({ p1Acc, timerLeft, timerTotal, onResolve }: Props) {
  const [value, setValue] = useState(0);
  const [taps, setTaps] = useState(0);
  const [resets, setResets] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const done = useRef(false);

  const apply = (op: "+5" | "-2" | "x2") => {
    if (done.current) return;
    sfxPop();
    let next = value;
    if (op === "+5") next += 5;
    else if (op === "-2") next = Math.max(0, next - 2);
    else next *= 2;

    let resetCount = resets;
    if (next > 20) {
      sfxSiren();
      next = 0;
      resetCount += 1;
      setResets(resetCount);
      setFlash("💥 ПЕРЕБОР! СТАБИЛЬНОСТЬ ВЫШЕ 20 — СБРОС В 0!");
    } else if (op === "-2" && value === 0) {
      setFlash("Отрицательный деплой запрещён регламентом 😉");
    } else {
      setFlash(null);
    }

    const tapCount = taps + 1;
    setValue(next);
    setTaps(tapCount);
    socket.emit("round:progress", { r3Value: next, r3Taps: tapCount, r3Resets: resetCount });
    if (next === 13) {
      done.current = true;
      sfxSuccess();
      onResolve("success");
    }
  };

  const betray = () => {
    if (done.current) return;
    done.current = true;
    sfxFail();
    onResolve("betrayal");
  };

  const danger = Math.max(0, Math.min(1, 1 - timerLeft / Math.max(1, timerTotal)));
  const hit = value === 13;

  return (
    <div className="comic-card anim-pop" style={{ width: "100%", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ textAlign: "center", lineHeight: 1.2 }}>
        <div style={{ fontSize: 18, fontWeight: 1000, color: "#DC2626" }}>⚠️ ОСТАНОВИ DROP DATABASE!</div>
        <div style={{ fontSize: 14, fontWeight: 800, color: "#475569", marginTop: 4 }}>
          Выстави ровно <b>13</b>. Уйдёшь выше 20 — всё сбросится в 0!
        </div>
      </div>

      {/* DROP DATABASE fuse: burns down with the round timer */}
      <div aria-hidden style={{ position: "relative", height: 30, borderRadius: 10, border: "3px solid var(--ink)", background: "#1E2430", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, width: `${danger * 100}%`, background: "linear-gradient(90deg, #F59E0B, #EF4444)", transition: "width 900ms linear" }} />
        <div className={timerLeft <= 5 ? "anim-urgent" : undefined} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", fontSize: 14, fontWeight: 1000, letterSpacing: "0.04em", textShadow: "0 1px 0 #1E2430" }}>
          DROP DATABASE
        </div>
      </div>

      <div className={hit ? "anim-pop-back" : flash ? "anim-shake" : undefined} style={{ background: "#1E2430", color: flash ? "#FCA5A5" : "#FDE047", borderRadius: 18, padding: "14px 0", textAlign: "center", fontSize: 68, fontWeight: 1000, lineHeight: 1, border: "4px solid var(--ink)", fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>

      <div style={{ minHeight: 40, display: "grid", placeItems: "center", textAlign: "center", fontSize: 14, fontWeight: 900, color: flash ? "#DC2626" : "#475569", lineHeight: 1.2 }}>
        {flash ?? "Цель: 13. Кнопки ведут себя… странно."}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
        <div className="anim-jitter">
          <button type="button" className="comic-btn" onClick={() => apply("+5")} style={{ width: "100%", background: "#86EFAC", padding: "16px 4px", fontSize: 30, minHeight: 76 }}>
            +5
          </button>
        </div>
        <button type="button" className="comic-btn" onClick={() => apply("-2")} aria-label="Минус два" style={{ background: "#FCA5A5", padding: "16px 4px", fontSize: 30, minHeight: 76 }}>
          <span style={{ display: "block", transform: "rotate(180deg)" }} aria-hidden>
            -2
          </span>
        </button>
        <button type="button" className="comic-btn" onClick={() => apply("x2")} style={{ background: "#FDE047", padding: "16px 4px", fontSize: 30, minHeight: 76 }}>
          ×2
        </button>
      </div>

      <button type="button" className="comic-btn" onClick={betray} style={{ background: "#EA580C", color: "#fff", padding: "13px 12px", fontSize: 14, lineHeight: 1.2, minHeight: 56 }}>
        😈 Задеплоить в пятницу (слить {p1Acc})
      </button>
    </div>
  );
}
