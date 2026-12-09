import { CHARACTERS } from "../../../shared/roster";
import type { GameState } from "../../../shared/types";
import { hasBg } from "../../../shared/artManifest";
import { Backdrop } from "../../components/Fx";
import { Portrait, FaceGlyph } from "../../components/Portrait";
import { Sprite } from "../../components/Sprite";

export const LOBBY_BG = hasBg("lobby.jpg") ? "/assets/bg/lobby.jpg" : null;
export const BUSH_BG = hasBg("bush.png") ? "/assets/bg/bush.png" : null;

/** Nikita's spot on the path and the villain's bush — shared by the lobby and the intro. */
export const NIKITA_SPOT = { x: 790, bottom: 50, h: 600 };
export const MULYAZH_SPOT = { x: 250, bottom: 60, h: 610 };

/** The illustrated foreground bush (drawn above the villain so he can duck behind it). */
export function BushLayer() {
  if (!BUSH_BG) return null;
  return (
    <img
      src={BUSH_BG}
      alt=""
      draggable={false}
      decoding="async"
      style={{ position: "absolute", left: -24, bottom: -16, width: 600, height: "auto", pointerEvents: "none", zIndex: 6 }}
    />
  );
}

interface RosterProps {
  state: GameState;
  left: number;
  top: number;
  portrait?: number;
  cols?: number;
  gapX?: number;
  gapY?: number;
}

/** The 8 employee seats. Empty seats show a dashed silhouette; taken ones light up with the v3 face. */
export function LobbyRoster({ state, left, top, portrait = 88, cols = 4, gapX = 150, gapY = 122 }: RosterProps) {
  return (
    <div style={{ position: "absolute", left, top, display: "grid", gridTemplateColumns: `repeat(${cols}, ${gapX}px)`, rowGap: gapY - portrait - 32 }}>
      {CHARACTERS.map((c) => {
        const joined = state.players.find((p) => p.characterId === c.id);
        return (
          <div key={c.id} className={joined ? "anim-pop" : undefined} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            {joined ? (
              <Portrait id={c.id} size={portrait} highlight />
            ) : (
              <div
                style={{
                  width: portrait,
                  height: portrait,
                  borderRadius: "50%",
                  border: `${Math.max(3, portrait * 0.045)}px dashed rgba(30,36,48,0.6)`,
                  overflow: "hidden",
                  position: "relative",
                  flex: "none",
                  background: "#F1EBDD"
                }}
              >
                <FaceGlyph />
              </div>
            )}
            <div
              style={{
                background: joined ? "#FFFBF2" : "rgba(255,251,242,0.78)",
                color: joined ? "#1E2430" : "#64748B",
                border: `${joined ? 3 : 2.5}px solid ${joined ? "#1E2430" : "rgba(30,36,48,0.5)"}`,
                borderRadius: 999,
                padding: "2px 10px",
                fontSize: 17,
                fontWeight: 900,
                whiteSpace: "nowrap",
                boxShadow: joined ? "0 3px 0 #1E2430" : "none",
                lineHeight: 1.25
              }}
            >
              {joined ? `${c.shortName} ✓` : c.shortName}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface LobbyProps {
  state: GameState;
  qrDataUrl: string;
  joinUrl: string;
  onStart: () => void;
}

export default function LobbyScene({ state, qrDataUrl, joinUrl, onStart }: LobbyProps) {
  const joined = state.players.length;
  const canStart = joined >= 2;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={LOBBY_BG} />

      {/* Villain ducks behind the illustrated bush; Nikita waves on the path */}
      {BUSH_BG ? (
        <>
          <Sprite id="mulyazh" pose="steal" height={MULYAZH_SPOT.h} alt="Мистер Муляж" x={MULYAZH_SPOT.x} bottom={MULYAZH_SPOT.bottom} className="anim-bush-peek" style={{ zIndex: 4 }} />
          <BushLayer />
        </>
      ) : (
        <Sprite id="mulyazh" pose="steal" height={MULYAZH_SPOT.h} alt="Мистер Муляж" x={MULYAZH_SPOT.x} bottom={MULYAZH_SPOT.bottom} className="anim-edge-peek" />
      )}
      <Sprite id="nikita" pose="idle" height={NIKITA_SPOT.h} alt="Никита" x={NIKITA_SPOT.x} bottom={NIKITA_SPOT.bottom} className="anim-pop" />

      {/* Centred above Nikita's head: the wrapper centres, the pill animates (see MapScene) */}
      <div style={{ position: "absolute", left: 880, top: 292, transform: "translateX(-50%)", zIndex: 10 }}>
        <div className="anim-pop" style={{ background: "#FFFBF2", border: "3.5px solid var(--ink)", borderRadius: 999, padding: "6px 26px", fontSize: 24, fontWeight: 900, boxShadow: "0 4px 0 var(--ink)", whiteSpace: "nowrap" }}>
          IT-квест • Выбери себя на телефоне!
        </div>
      </div>

      {/* QR join card */}
      <div className="comic-card anim-pop" style={{ position: "absolute", left: 1504, top: 250, width: 384, padding: 20, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center", zIndex: 10 }}>
        <div style={{ fontSize: 26, fontWeight: 1000, lineHeight: 1.12 }}>
          ПОДКЛЮЧАЙСЯ
          <br />С ТЕЛЕФОНА!
        </div>
        {qrDataUrl ? (
          <img src={qrDataUrl} alt="QR для входа" draggable={false} style={{ width: 232, height: 232, borderRadius: 14, border: "4px solid var(--ink)", background: "#fff" }} />
        ) : (
          <div style={{ width: 232, height: 232, display: "grid", placeItems: "center", fontSize: 20, fontWeight: 900, border: "4px dashed var(--ink)", borderRadius: 14 }}>Генерация QR…</div>
        )}
        <div style={{ fontSize: 13, fontWeight: 800, color: "#475569", wordBreak: "break-all", lineHeight: 1.25 }}>{joinUrl || "…"}</div>
        <div style={{ fontSize: 20, fontWeight: 1000 }}>
          В команде: <span style={{ color: canStart ? "#16A34A" : "#B45309" }}>{joined} из 8</span>
        </div>
        <button
          className="comic-btn"
          type="button"
          disabled={!canStart}
          onClick={onStart}
          style={{ width: "100%", background: canStart ? "#22C55E" : "#CBD5E1", color: canStart ? "#fff" : "#475569", padding: "12px 16px", fontSize: 26 }}
        >
          ▶ В ПРОД!
        </button>
      </div>

      <LobbyRoster state={state} left={1296} top={792} />
    </div>
  );
}
