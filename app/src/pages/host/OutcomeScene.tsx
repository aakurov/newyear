import { ROUNDS } from "../../../shared/roster";
import type { GameState } from "../../../shared/types";
import { animUrl } from "../../../shared/roster";
import { Backdrop } from "../../components/Fx";
import { Portrait } from "../../components/Portrait";
import { NamePill, Sprite, liveClass } from "../../components/Sprite";
import { hasVortex, roundBg } from "./RoundScene";

const TINT = {
  success: "linear-gradient(180deg, rgba(34,197,94,0.30), rgba(21,128,61,0.52))",
  fail: "linear-gradient(180deg, rgba(239,68,68,0.34), rgba(153,27,27,0.58))",
  betrayal: "linear-gradient(180deg, rgba(249,115,22,0.34), rgba(154,52,18,0.58))"
} as const;

/** Spinning whirlpool the eliminated colleague is dragged into (transparent AniCraft WebP, CSS fallback). */
function Vortex() {
  const size = 300;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size }}>
      {hasVortex ? (
        <img src={animUrl("vortex", "spin")} alt="" draggable={false} style={{ width: size, height: size, display: "block" }} />
      ) : (
        <>
          <div
            className="anim-vortex"
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: "6px solid var(--ink)",
              background: "conic-gradient(#E0F2FE 0 14%, #93C5FD 14% 28%, #E0F2FE 28% 42%, #BAE6FD 42% 57%, #E0F2FE 57% 71%, #60A5FA 71% 86%, #E0F2FE 86% 100%)",
              boxShadow: "0 8px 0 var(--ink)"
            }}
          />
          <div style={{ position: "absolute", left: 74, top: 74, width: size - 148, height: size - 148, borderRadius: "50%", background: "radial-gradient(circle at 50% 45%, #0F172A 0 46%, #1E293B 70%, #3B82F6 100%)", border: "5px solid var(--ink)" }} />
        </>
      )}
    </div>
  );
}

interface OutcomeProps {
  state: GameState;
  onNext: () => void;
}

/** Round result: the victim spirals into the vortex, or the whole team celebrates. */
export default function OutcomeScene({ state, onNext }: OutcomeProps) {
  const o = state.lastOutcome;
  const round = (o?.roundId ?? state.currentRound ?? 1) as 1 | 2 | 3 | 4;
  const victim = state.players.find((p) => p.playerId === o?.eliminatedPlayerId);
  const saved = state.players.filter((p) => p.playerId === state.target1Id || p.playerId === state.target2Id);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={roundBg(round)} />
      {o && <div style={{ position: "absolute", inset: 0, background: TINT[o.type] }} />}

      <div className="comic-card anim-pop-back" style={{ position: "absolute", left: 210, top: 150, width: 1500, minHeight: 660, padding: "36px 48px 28px", zIndex: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "600px 1fr", alignItems: "center", minHeight: 470 }}>
          {/* Stage side — its own 600×500 box: the card animates a transform, so everything inside is placed in box coordinates */}
          <div style={{ position: "relative", height: 500 }}>
            {victim ? (
              <>
                <div style={{ position: "absolute", left: 150, top: 96 }}>
                  <Vortex />
                </div>
                {/* The victim stands in the vortex's eye and is swirled into it */}
                <Sprite id={victim.characterId} pose="panic" height={330} alt={victim.shortName} x={300} bottom={89} origin="50% 50%" className="anim-sucked" shadow={false} />
                <div style={{ position: "absolute", left: 0, top: 436, width: 600, textAlign: "center" }}>
                  <NamePill color="#FCA5A5" style={{ fontSize: 24 }}>
                    👋 {victim.shortName} → воронка
                  </NamePill>
                </div>
              </>
            ) : (
              <>
                {saved.map((p, i) => (
                  <Sprite key={p.playerId} id={p.characterId} pose="victory" height={330} alt={p.shortName} x={saved.length > 1 ? 170 + i * 260 : 300} bottom={70} className={liveClass(p.characterId, "victory", "anim-hop")} delay={i * 140} />
                ))}
                <div style={{ position: "absolute", left: 0, top: 440, width: 600, textAlign: "center" }}>
                  <NamePill color="#86EFAC" style={{ fontSize: 24 }}>
                    🎉 Коллеги спасены!
                  </NamePill>
                </div>
              </>
            )}
          </div>

          {/* Text side */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 1000, color: "#64748B", letterSpacing: "0.04em" }}>
              {o?.type === "success" ? "✅ РАУНД ПРОЙДЕН" : o?.type === "betrayal" ? "😈 КОЛЛЕГУ СЛИЛИ" : "💀 ВРЕМЯ ВЫШЛО"} • {ROUNDS[round].place}
            </div>
            <div className="anim-pop-back" style={{ fontSize: 58, fontWeight: 1000, lineHeight: 1.05, color: o?.type === "success" ? "#15803D" : o?.type === "betrayal" ? "#C2410C" : "#B91C1C" }}>
              {o?.headline}
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.3, color: "#334155" }}>{o?.description}</div>
            {victim?.eliminatedReason && (
              <div style={{ alignSelf: "flex-start", background: "#FEE2E2", color: "#B91C1C", border: "3px solid var(--ink)", borderRadius: 999, padding: "5px 20px", fontSize: 20, fontWeight: 1000 }}>
                Причина: {victim.eliminatedReason}
              </div>
            )}
          </div>
        </div>

        {/* Roster after the round */}
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 18, marginTop: 18, paddingTop: 20, borderTop: "3px dashed #CBD5E1" }}>
          {state.players.map((p) => (
            <div key={p.playerId} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, opacity: p.alive ? 1 : 0.55 }}>
              <Portrait id={p.characterId} size={64} grayscale={!p.alive} />
              <span style={{ fontSize: 15, fontWeight: 900, whiteSpace: "nowrap" }}>{p.shortName}</span>
            </div>
          ))}
        </div>

        <button className="comic-btn" type="button" onClick={onNext} style={{ position: "absolute", right: 28, bottom: 24, background: "#FDE047", padding: "10px 22px", fontSize: 19 }}>
          Дальше →
        </button>
      </div>
    </div>
  );
}
