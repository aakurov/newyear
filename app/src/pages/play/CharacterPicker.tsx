import { useEffect, useRef, useState } from "react";
import { CHARACTERS } from "../../../shared/roster";
import type { CharacterId, GameState } from "../../../shared/types";
import { Portrait } from "../../components/Portrait";

interface PickerProps {
  state: GameState;
  connected: boolean;
  joiningId: CharacterId | null;
  error: string | null;
  onPick: (id: CharacterId) => void;
}

/** "Кто ты?" — 8 big one-thumb buttons with the v3 portraits. */
export default function CharacterPicker({ state, connected, joiningId, error, onPick }: PickerProps) {
  // Make sure no leftover iOS keyboard covers the picker.
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, []);

  return (
    <div className="stagger" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, width: "100%" }}>
      <div className="comic-card" style={{ width: "100%", padding: "14px 16px", textAlign: "center", background: "#FCD34D" }}>
        {/* "ФГИС ТП" never splits across lines on a narrow phone: the break falls before the system name */}
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 1000, lineHeight: 1.1 }}>
          ОХОТА ЗА АКТАМИ <span style={{ whiteSpace: "nowrap" }}>ФГИС ТП</span>
        </h1>
        <div style={{ fontSize: 15, fontWeight: 900, marginTop: 4 }}>Выбери себя — и следи за большим экраном!</div>
        <div style={{ fontSize: 13, fontWeight: 800, marginTop: 6, color: connected ? "#15803D" : "#B45309" }}>
          {connected ? "🟢 На связи" : "🟡 Подключение…"}
        </div>
      </div>

      {error && (
        <div className="comic-card anim-pop" role="alert" style={{ width: "100%", padding: 12, background: "#FEE2E2", color: "#B91C1C", fontWeight: 900, textAlign: "center", fontSize: 15, lineHeight: 1.25 }}>
          {error}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, width: "100%" }}>
        {CHARACTERS.map((c) => {
          const holder = state.players.find((p) => p.characterId === c.id);
          const taken = Boolean(holder && (holder.isBot || holder.connected));
          const busy = Boolean(joiningId);
          return (
            <button
              key={c.id}
              type="button"
              className="comic-btn"
              disabled={taken || !connected || busy}
              onClick={() => onPick(c.id)}
              style={{ flexDirection: "column", gap: 6, padding: "12px 8px", background: joiningId === c.id ? "#FEF08A" : "#FFFBF2", color: "#1E2430", minHeight: 150 }}
            >
              <Portrait id={c.id} size={66} grayscale={taken} />
              <span style={{ fontSize: 17, fontWeight: 1000, lineHeight: 1.1 }}>{c.shortName}</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#64748B", lineHeight: 1.15 }}>{taken ? "Уже занят" : c.roleTitle}</span>
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: 13, fontWeight: 800, color: "#334155", textAlign: "center", lineHeight: 1.3, textShadow: "0 1px 0 rgba(255,251,242,0.8)", padding: "0 8px 4px" }}>
        В команде {state.players.length} из 8. Ведущий нажмёт «В ПРОД!» — и начнётся охота за актами.
      </div>
    </div>
  );
}

/** Cooldown-guarded shout buttons shared by alive players, eliminated players and the audience. */
export function ShoutGrid({ onShout, title }: { onShout: (text: string) => void; title: string }) {
  const [cool, setCool] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const fire = (text: string) => {
    if (cool) return;
    onShout(text);
    setCool(true);
    timer.current = window.setTimeout(() => setCool(false), 1200);
  };

  return (
    <div className="comic-card anim-pop" style={{ width: "100%", padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 15, fontWeight: 1000, textAlign: "center", lineHeight: 1.25 }}>{title}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        {SHOUTS.map((txt, i) => (
          <button
            key={txt}
            type="button"
            className="comic-btn"
            disabled={cool}
            onClick={() => fire(txt)}
            style={{ background: SHOUT_COLORS[i % SHOUT_COLORS.length], padding: "12px 8px", fontSize: 14, lineHeight: 1.15, minHeight: 56 }}
          >
            {txt}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#64748B", textAlign: "center" }}>{cool ? "Облачко улетело на экран! 📣" : "Жми — и твоё облачко всплывёт на общем экране"}</div>
    </div>
  );
}

const SHOUTS = ["ЖМИ КРЕСТИК! ❌", "ЭТО БАГ! 🐛", "СЛИВАЙ ЕГО! 😈", "ПЕРЕЗАГРУЗИ РОУТЕР! 📶", "МУЛЯЖ, НЕ ДЕПЛОЙ! 🚫", "НЕ ПО ГОСТУ! 📜", "СПАСИ МЕНЯ! 😱", "ЭТО ФИЧА! ✨"];
const SHOUT_COLORS = ["#FEF9C3", "#FED7AA", "#FECACA", "#BAE6FD", "#BBF7D0", "#E9D5FF", "#FDE68A", "#A5F3FC"];
