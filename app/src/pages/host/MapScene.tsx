import { useEffect, useState } from "react";
import { ROUND_IDS, ROUNDS } from "../../../shared/roster";
import type { GameState, RoundId } from "../../../shared/types";
import { hasBg } from "../../../shared/artManifest";
import { Backdrop } from "../../components/Fx";
import { Portrait } from "../../components/Portrait";

const START = { x: 250, y: 690 };
/** Tokens on their first leg set out from the office doorstep, clear of the parchment's edge. */
const DOOR = { x: 350, y: 690 };
/** The four IT locations on the parchment, left to right. A node is the centre of its whole stamp column. */
const NODES: Record<RoundId, { x: number; y: number }> = {
  1: { x: 500, y: 600 },
  2: { x: 880, y: 520 },
  3: { x: 1260, y: 620 },
  4: { x: 1590, y: 520 }
};
/**
 * The round picture sits this many pixels above its node: the column (picture + optional "СЮДА!" pill +
 * name) is centred on the node, and the tokens must orbit the picture, not the column.
 */
const PICTURE_LIFT = { current: 56, other: 34 } as const;
const STAMP_COLORS = ["#BAE6FD", "#DDD6FE", "#FECACA", "#FDE68A"];

const trail = (() => {
  let d = `M ${START.x} ${START.y}`;
  let prev = START;
  for (const id of ROUND_IDS) {
    const n = NODES[id];
    const mx = (prev.x + n.x) / 2;
    d += ` C ${mx} ${prev.y}, ${mx} ${n.y}, ${n.x} ${n.y}`;
    prev = n;
  }
  return d;
})();

/**
 * Offset of the i-th of `count` tokens in the fan above a location stamp. Tokens sit in an arc
 * over the stamp so they never cover the place name printed underneath it.
 */
function fanOffset(count: number, i: number): { x: number; y: number } {
  const t = count <= 1 ? 0.5 : i / (count - 1);
  const angle = Math.PI * (1.12 + 0.76 * t);
  return { x: Math.cos(angle) * 184, y: Math.sin(angle) * 148 };
}

interface MapProps {
  state: GameState;
}

/** Adventure map: the survivors' tokens travel to the next IT location. */
export default function MapScene({ state }: MapProps) {
  const current = state.currentRound ?? 1;
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    // Tokens start where the last round ended and glide to the new location. Two frames guarantee
    // the start position is painted first. A tab that is not being rendered (occluded or background
    // window) never fires requestAnimationFrame, so a timer makes sure the tokens arrive anyway.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setArrived(true)));
    const timer = window.setTimeout(() => setArrived(true), 600);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  const mapBg = hasBg("map.jpg") ? "/assets/bg/map.jpg" : hasBg("lobby.jpg") ? "/assets/bg/lobby.jpg" : null;

  // Where each token ends up: the fallen stay at the location of their round, the rest move on.
  const stopOf = (p: GameState["players"][number]): RoundId => (p.alive ? current : ((p.eliminatedInRound ?? current) as RoundId));
  const alive = state.players.filter((p) => p.alive).length;
  const size = state.players.length > 6 ? 54 : 64;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={mapBg} dim={hasBg("map.jpg") ? 0.12 : 0.55} />

      <div style={{ position: "absolute", left: 960, top: 46, transform: "translateX(-50%)", zIndex: 12 }}>
        <div className="comic-card anim-pop-back" style={{ padding: "12px 60px", background: "#FCD34D", textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontSize: 46, fontWeight: 1000, lineHeight: 1.1 }}>🗺️ КАРТА ОХОТЫ ЗА АКТАМИ</div>
          <div style={{ fontSize: 24, fontWeight: 900, marginTop: 2 }}>
            Раунд {current} из 4 → <span style={{ color: "#B45309" }}>{ROUNDS[current].place}</span>
          </div>
        </div>
      </div>

      {/* Parchment */}
      <div className="comic-card anim-pop" style={{ position: "absolute", left: 130, top: 270, width: 1660, height: 540, background: "#FFF7E0", transform: "rotate(-0.8deg)", zIndex: 5, overflow: "hidden" }}>
        <svg width="1660" height="540" viewBox="0 0 1660 540" style={{ position: "absolute", left: -130, top: -270, overflow: "visible" }} aria-hidden>
          <path d={trail} fill="none" stroke="#1E2430" strokeWidth="9" strokeLinecap="round" strokeDasharray="2 28" />
        </svg>
        {/* Office label sits under the starting point, off the dotted trail */}
        <div style={{ position: "absolute", left: START.x - 130 - 110 + 46, top: START.y - 270 + 26, width: 220, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
          <div style={{ fontSize: 40, lineHeight: 1 }}>🏠</div>
          <div style={{ fontSize: 17, fontWeight: 1000, background: "#FFFBF2", border: "3px solid var(--ink)", borderRadius: 999, padding: "1px 12px", whiteSpace: "nowrap" }}>Офис</div>
        </div>
      </div>

      {/* Location stamps — every stop keeps its colour; badges and the ring mark the progress */}
      {ROUND_IDS.map((id) => {
        const n = NODES[id];
        const isCurrent = id === current;
        const isPast = id < current;
        const art = hasBg(`r${id}.jpg`) ? `/assets/bg/r${id}.jpg` : null;
        return (
          <div key={id} style={{ position: "absolute", left: n.x, top: n.y, transform: "translate(-50%, -50%)", zIndex: 8 }}>
            <div className={isCurrent ? "anim-pop-back" : "anim-pop"} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: 200,
                  height: 200,
                  borderRadius: "50%",
                  border: `8px solid ${isCurrent ? "#EA580C" : "#1E2430"}`,
                  boxShadow: isCurrent ? "0 0 0 8px #FEF08A, 0 8px 0 #1E2430" : "0 7px 0 #1E2430",
                  backgroundImage: art ? `url(${art})` : undefined,
                  backgroundSize: "190%",
                  backgroundPosition: "center",
                  backgroundColor: STAMP_COLORS[id - 1],
                  display: "grid",
                  placeItems: "center",
                  fontSize: 84,
                  fontWeight: 1000,
                  WebkitTextStroke: `3px #1E2430`,
                  paintOrder: "stroke fill",
                  opacity: isCurrent ? 1 : 0.94,
                  position: "relative"
                }}
              >
                {!art && id}
                <div
                  style={{
                    position: "absolute",
                    right: -8,
                    top: -8,
                    width: 58,
                    height: 58,
                    borderRadius: "50%",
                    background: isPast ? "#22C55E" : isCurrent ? "#F59E0B" : "#E2E8F0",
                    border: "4px solid var(--ink)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 28
                  }}
                >
                  {isPast ? "✓" : isCurrent ? "🔥" : "🔒"}
                </div>
              </div>
              {isCurrent && (
                <div className="anim-bob" style={{ background: "#EA580C", color: "#fff", border: "3px solid var(--ink)", borderRadius: 999, padding: "2px 18px", fontSize: 22, fontWeight: 1000, whiteSpace: "nowrap" }}>
                  СЮДА!
                </div>
              )}
              <div style={{ textAlign: "center", maxWidth: 300 }}>
                <div style={{ fontSize: 26, fontWeight: 1000, lineHeight: 1.1 }}>{ROUNDS[id].place}</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: "#475569", lineHeight: 1.15, marginTop: 2 }}>{ROUNDS[id].title}</div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Survivor / eliminated tokens, fanned out above their location */}
      {state.players.map((p, i) => {
        const dead = !p.alive && p.eliminatedInRound !== null;
        const to = stopOf(p);
        const seated = state.players.filter((q) => stopOf(q) === to);
        const index = seated.findIndex((q) => q.playerId === p.playerId);
        const off = fanOffset(seated.length, Math.max(0, index));
        const lift = to === current ? PICTURE_LIFT.current : PICTURE_LIFT.other;
        const dest = { x: NODES[to].x + off.x - size / 2, y: NODES[to].y - lift + off.y - size / 2 };
        // The living glide in from the previous stop (bunched up, then they spread out);
        // the fallen already rest where they dropped.
        const fromStop = current <= 1 ? DOOR : { x: NODES[current - 1 as RoundId].x, y: NODES[current - 1 as RoundId].y - PICTURE_LIFT.other };
        const from = { x: fromStop.x + off.x * 0.4 - size / 2, y: fromStop.y + off.y * 0.4 - size / 2 };
        const at = arrived || dead ? dest : from;
        return (
          <div
            key={p.playerId}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              zIndex: 9,
              transform: `translate(${at.x}px, ${at.y}px)`,
              transition: arrived && !dead ? `transform 1700ms var(--ease-in-out) ${i * 110}ms` : undefined
            }}
          >
            <Portrait id={p.characterId} size={size} grayscale={!p.alive} highlight={p.alive} />
            {dead && (
              <div style={{ position: "absolute", right: -4, bottom: -4, width: 28, height: 28, borderRadius: "50%", background: "#DC2626", color: "#fff", border: "3px solid var(--ink)", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 1000 }}>
                ✕
              </div>
            )}
          </div>
        );
      })}

      {/* Centred pills: the wrapper centres, the inner element animates (a transform animation
          would otherwise override the centring transform) */}
      <div style={{ position: "absolute", left: 960, top: 872, transform: "translateX(-50%)", zIndex: 12 }}>
        <div className="anim-pop" style={{ background: "#FFFBF2", border: "3.5px solid var(--ink)", borderRadius: 999, padding: "10px 36px", fontSize: 30, fontWeight: 1000, boxShadow: "0 5px 0 var(--ink)", whiteSpace: "nowrap" }}>
          Готовьте телефоны… Врываемся: <span style={{ color: "#B45309" }}>{ROUNDS[current].place}</span>!
        </div>
      </div>
      <div style={{ position: "absolute", left: 960, top: 952, transform: "translateX(-50%)", zIndex: 12 }}>
        <div className="anim-pop" style={{ animationDelay: "140ms", background: "#FFFBF2", border: "3px solid var(--ink)", borderRadius: 999, padding: "4px 26px", fontSize: 22, fontWeight: 900, boxShadow: "0 4px 0 var(--ink)", whiteSpace: "nowrap" }}>
          Выживших героев: <span style={{ color: "#15803D" }}>{alive}</span> из {state.players.length}
        </div>
      </div>
    </div>
  );
}
