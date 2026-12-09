import type { GameState, PlayerState } from "../../../shared/types";
import { Backdrop, Confetti } from "../../components/Fx";
import { Portrait } from "../../components/Portrait";
import { NamePill, Sprite, liveClass } from "../../components/Sprite";
import { LOBBY_BG } from "./LobbyScene";

const ENDING_STYLE = {
  perfect: { emoji: "🏆", color: "#15803D", tag: "ИДЕАЛЬНАЯ ПОБЕДА" },
  chaotic: { emoji: "🔥", color: "#B45309", tag: "ХАОТИЧНАЯ ПОБЕДА" },
  betrayal: { emoji: "😈", color: "#C2410C", tag: "КОВАРНАЯ ПОБЕДА" }
} as const;

interface FinaleProps {
  state: GameState;
  onRestart: () => void;
}

/** Three endings, confetti, the survivors' prize board and the absurd IT awards. */
export default function FinaleScene({ state, onRestart }: FinaleProps) {
  const f = state.finale;
  if (!f) return null;
  const style = ENDING_STYLE[f.ending];
  const nikita = state.players.find((p) => p.characterId === "nikita");
  const nikitaRemote = Boolean(nikita && !nikita.alive);
  const survivors = f.survivors;
  const cols = survivors.length > 4 ? 4 : Math.max(1, survivors.length);
  // Full rows spread evenly, a short last row sits in the middle.
  const rows = survivors.reduce<PlayerState[][]>((acc, p, i) => {
    (acc[Math.floor(i / cols)] ??= []).push(p);
    return acc;
  }, []);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={LOBBY_BG} />
      <Confetti />

      {/* Villain defeated / Nikita with the folder */}
      <Sprite id="mulyazh" pose="caught" height={500} alt="Мистер Муляж повержен" x={1640} bottom={230} className="anim-pop" />
      <Sprite
        id="nikita"
        pose="victory"
        height={560}
        alt="Никита с актами"
        x={330}
        bottom={230}
        className={liveClass("nikita", "victory", "anim-hop")}
        style={nikitaRemote ? { filter: "grayscale(1)", zIndex: 4 } : { zIndex: 4 }}
      />
      {nikitaRemote && (
        <div style={{ position: "absolute", left: 330 - 150, top: 262, width: 300, textAlign: "center", zIndex: 14 }}>
          <NamePill color="#DDD6FE" style={{ fontSize: 18 }}>
            Никита вещает с удалёнки 👻
          </NamePill>
        </div>
      )}

      {/* Headline */}
      <div className="comic-card anim-pop-back" style={{ position: "absolute", left: 620, top: 300, width: 900, padding: "22px 36px 26px", textAlign: "center", zIndex: 12 }}>
        <div style={{ display: "inline-block", background: style.color, color: "#fff", border: "3px solid var(--ink)", borderRadius: 999, padding: "3px 22px", fontSize: 20, fontWeight: 1000, letterSpacing: "0.04em" }}>
          {style.emoji} {style.tag}
        </div>
        <div style={{ fontSize: 52, fontWeight: 1000, lineHeight: 1.08, marginTop: 8, color: style.color }}>{f.headline}</div>
        <div style={{ fontSize: 23, fontWeight: 800, lineHeight: 1.3, color: "#334155", marginTop: 8 }}>{f.description}</div>
      </div>

      <button className="comic-btn anim-pop" type="button" onClick={onRestart} style={{ position: "absolute", left: 1584, top: 76, background: "#22C55E", color: "#fff", padding: "16px 26px", fontSize: 25, zIndex: 13 }}>
        ⟲ СЫГРАТЬ РЕВАНШ
      </button>

      {/* Prize board */}
      <div className="comic-card anim-pop" style={{ position: "absolute", left: 560, top: 566, width: 800, padding: "16px 24px 18px", textAlign: "center", zIndex: 12 }}>
        <div style={{ fontSize: 24, fontWeight: 1000, color: "#B45309" }}>🏆 ВЫЖИВШИЕ ГЕРОИ — ПОЛУЧАЮТ ПРИЗ!</div>
        {survivors.length > 0 ? (
          <div style={{ marginTop: 10 }}>
            {rows.map((row, r) => (
              <div key={r} style={{ display: "flex", justifyContent: "center" }}>
                {row.map((p, i) => (
                  <div key={p.playerId} className="anim-hop" style={{ width: `${100 / cols}%`, display: "flex", flexDirection: "column", alignItems: "center", gap: 2, animationDelay: `${(r * cols + i) * 90}ms` }}>
                    <Portrait id={p.characterId} size={78} highlight />
                    <span style={{ fontSize: 17, fontWeight: 1000, lineHeight: 1.1 }}>{p.shortName}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 8 }}>Все ушли на удалёнку — приз забирает Никита!</div>
        )}
      </div>

      {/* Absurd IT awards */}
      <div style={{ position: "absolute", left: 60, top: 852, width: 1800, display: "flex", gap: 18, justifyContent: "center", zIndex: 12 }}>
        {f.awards.length === 0 && (
          <div className="comic-card anim-pop" style={{ padding: "18px 30px", fontSize: 24, fontWeight: 1000 }}>
            🏅 Номинаций нет — играем без сливов и падений. Редкий случай!
          </div>
        )}
        {f.awards.map((a) => {
          return (
            <div key={a.title} className="comic-card anim-pop" style={{ flex: "1 1 0", minWidth: 0, maxWidth: 436, padding: "14px 16px", display: "flex", alignItems: "center", gap: 14 }}>
              <Portrait id={a.winnerCharacterId ?? "nikita"} size={92} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 21, fontWeight: 1000, lineHeight: 1.1 }}>
                  {a.emoji} «{a.title}»
                </div>
                <div style={{ fontSize: 23, fontWeight: 1000, color: "#2563EB", lineHeight: 1.15 }}>{a.winnerName}</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#475569", lineHeight: 1.2 }}>{a.reason}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
