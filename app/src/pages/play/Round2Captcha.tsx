import { useRef, useState } from "react";
import { CAPTCHA_TILES, isCaptchaValid } from "../../../shared/roster";
import type { RoundResult } from "../../../shared/types";
import { socket } from "../../lib/socket";
import { sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import type { GameProps } from "./Round1Invites";

/** Round 2 — absurd 3×3 captcha. One wrong check is forgiven, the second bans the team. */
export default function Round2Captcha({ p1Acc, onResolve }: GameProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const done = useRef(false);

  const toggle = (id: string) => {
    if (done.current) return;
    sfxPop();
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : selected.length < 2 ? [...selected, id] : [selected[1], id];
    setSelected(next);
    setNote(null);
    socket.emit("round:progress", { r2Selected: next, r2Tries: tries });
  };

  const check = () => {
    if (done.current || selected.length !== 2) return;
    if (isCaptchaValid(selected)) {
      done.current = true;
      sfxSuccess();
      onResolve("success");
      return;
    }
    sfxFail();
    const nextTries = tries + 1;
    setTries(nextTries);
    socket.emit("round:progress", { r2Selected: selected, r2Tries: nextTries });
    if (nextTries >= 2) {
      done.current = true;
      onResolve("fail");
      return;
    }
    setNote("Мимо! «ВЫ РОБОТ?»… Последняя попытка — зал подсказывает!");
    setSelected([]);
    socket.emit("round:progress", { r2Selected: [], r2Tries: nextTries });
  };

  const betray = () => {
    if (done.current) return;
    done.current = true;
    sfxFail();
    onResolve("betrayal");
  };

  return (
    <div className="comic-card anim-pop" style={{ width: "100%", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ textAlign: "center", lineHeight: 1.2 }}>
        <div style={{ fontSize: 16, fontWeight: 1000 }}>🤖 Проверка на нейросеть • Капча ФГИС ТП</div>
        <div style={{ fontSize: 14, fontWeight: 800, color: "#475569", marginTop: 4 }}>Выбери 2 элемента, на которых держится весь прод ФГИС ТП!</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }} role="group" aria-label="Капча 3 на 3">
        {CAPTCHA_TILES.map((t) => {
          const on = selected.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              className={`comic-btn ${on ? "anim-pop-back" : ""}`}
              aria-pressed={on}
              onClick={() => toggle(t.id)}
              style={{ flexDirection: "column", gap: 4, padding: "10px 2px", minHeight: 96, background: on ? "#FEF08A" : "#fff", borderColor: on ? "#EA580C" : "#1E2430" }}
            >
              <span style={{ fontSize: 32, lineHeight: 1 }}>{t.emoji}</span>
              {/* 11.5px keeps the longest label («финал_2.docx», 86 px at 12px) on one line even on a 375 px phone */}
              <span style={{ fontSize: 11.5, fontWeight: 1000, lineHeight: 1.15, overflowWrap: "anywhere" }}>{t.label}</span>
              {on && <span style={{ position: "absolute", right: -8, top: -8, width: 28, height: 28, borderRadius: "50%", background: "#EA580C", color: "#fff", border: "3px solid var(--ink)", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 1000 }}>✓</span>}
            </button>
          );
        })}
      </div>

      <div style={{ minHeight: 40, display: "grid", placeItems: "center", textAlign: "center", fontSize: 14, fontWeight: 900, color: "#DC2626", lineHeight: 1.2 }}>
        {note ?? (tries === 1 ? "Одна ошибка прощена. Вторая — бан (код 418)!" : "Выбрано 2 плитки — жми «Проверить». Ошибёшься дважды — вся команда боты!")}
      </div>

      <button type="button" className="comic-btn" disabled={selected.length !== 2} onClick={check} style={{ background: "#2563EB", color: "#fff", padding: "14px", fontSize: 18, minHeight: 58 }}>
        ✅ ПРОВЕРИТЬ ({selected.length}/2)
      </button>
      <button type="button" className="comic-btn" onClick={betray} style={{ background: "#F97316", color: "#fff", padding: "13px 12px", fontSize: 14, lineHeight: 1.2, minHeight: 56 }}>
        😈 Подставить {p1Acc} как бота и пройти без капчи
      </button>
    </div>
  );
}
