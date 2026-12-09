import { useEffect, useState, type ReactNode } from "react";
import { Bot, Pause, Play, RotateCcw, Settings, SkipForward, TimerOff, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { accName } from "../../shared/roster";
import type { GameState, RoundResult } from "../../shared/types";
import { socket } from "../lib/socket";

interface HostPanelProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
}

const BTN: React.CSSProperties = { padding: "10px 10px", fontSize: 14 };

/** Restaurant safety net: pause, skip, auto-decide, bots, restart, QR link. Rendered unscaled on top of the TV stage. */
export default function HostPanel({ state, muted, onToggleMute }: HostPanelProps) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(state.joinUrl);
  // Keep the field in sync when the server corrects the link (deployed host instead of LAN IP).
  useEffect(() => setUrl(state.joinUrl), [state.joinUrl]);
  const p1 = state.players.find((p) => p.playerId === state.target1Id);
  const decider = state.players.find((p) => p.playerId === state.deciderId);
  const deciderLost = Boolean(decider && !decider.isBot && !decider.connected);
  const phase = state.phase;

  const auto = (result: RoundResult) => socket.emit("host:forceResolve", result);

  return (
    <div style={{ position: "fixed", left: 14, top: 12, zIndex: 100, display: "flex", gap: 8, alignItems: "flex-start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {/* The alarm wraps onto a second row so it never reaches the round title, which starts at x = 268. */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, maxWidth: 250 }}>
          <button className="comic-btn" type="button" onClick={() => setOpen((v) => !v)} style={{ ...BTN, background: open ? "#FDE047" : "#FFFBF2", padding: "8px 14px" }} aria-expanded={open}>
            <Settings size={17} /> Пульт ведущего
          </button>
          <button className="comic-btn" type="button" onClick={onToggleMute} style={{ ...BTN, background: "#FFFBF2", padding: "8px 12px" }} title={muted ? "Включить звук (M)" : "Выключить звук (M)"} aria-label={muted ? "Включить звук" : "Выключить звук"}>
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          {deciderLost && phase === "round" && (
            <button className="comic-btn anim-urgent" type="button" onClick={() => setOpen(true)} style={{ ...BTN, background: "#FCA5A5", padding: "8px 14px" }} title="Решала потерял связь — открой пульт и выберите исход">
              Решала не на связи!
            </button>
          )}
        </div>

        {open && (
          <div className="comic-card anim-pop" style={{ width: 380, padding: 16, display: "flex", flexDirection: "column", gap: 14, maxHeight: "calc(100vh - 76px)", overflowY: "auto", background: "rgba(255,251,242,0.98)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 16 }}>🎛️ Пульт ведущего</strong>
              <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть пульт" style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "grid", placeItems: "center" }}>
                <X size={20} />
              </button>
            </div>

            {/* QR link */}
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, fontWeight: 800 }}>
              Ссылка для QR-кода (туннель / Wi-Fi)
              <span style={{ display: "flex", gap: 6 }}>
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") socket.emit("host:setJoinUrl", url);
                  }}
                  placeholder="https://xxxx.trycloudflare.com/play"
                  style={{ flex: 1, minWidth: 0, padding: "8px 10px", border: "2.5px solid var(--ink)", borderRadius: 10, fontSize: 13, fontWeight: 700, fontFamily: "inherit" }}
                />
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:setJoinUrl", url)} style={{ ...BTN, background: "#F59E0B" }}>
                  OK
                </button>
              </span>
            </label>

            {/* Phase controls */}
            {phase === "lobby" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:addBots", { fill: false })} style={{ ...BTN, background: "#E0E7FF" }}>
                  <Bot size={16} /> +3 бота
                </button>
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:addBots", { fill: true })} style={{ ...BTN, background: "#E0E7FF" }}>
                  <Bot size={16} /> Боты до 8
                </button>
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:removeBots")} style={{ ...BTN, background: "#FFFBF2", gridColumn: "1 / -1" }}>
                  <Trash2 size={15} /> Убрать ботов
                </button>
                <button
                  className="comic-btn"
                  type="button"
                  disabled={state.players.length < 2}
                  onClick={() => {
                    socket.emit("host:startGame");
                    setOpen(false);
                  }}
                  style={{ ...BTN, gridColumn: "1 / -1", background: state.players.length >= 2 ? "#22C55E" : "#CBD5E1", color: state.players.length >= 2 ? "#fff" : "#475569", fontSize: 17 }}
                >
                  <Play size={18} /> В ПРОД! ({state.players.length}/8)
                </button>
              </div>
            )}

            {(phase === "intro" || phase === "map" || phase === "outcome") && (
              <button className="comic-btn" type="button" onClick={() => socket.emit("host:nextStep")} style={{ ...BTN, background: "#22C55E", color: "#fff", fontSize: 15 }}>
                <SkipForward size={17} /> Дальше <span style={{ fontWeight: 700, opacity: 0.75 }}>(Пробел)</span>
              </button>
            )}

            {phase === "round" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:togglePause")} style={{ ...BTN, background: "#FDE047" }}>
                  {state.paused ? <Play size={16} /> : <Pause size={16} />} {state.paused ? "Продолжить" : "Пауза"}
                </button>
                <button className="comic-btn" type="button" onClick={() => socket.emit("host:skipTimer")} style={{ ...BTN, background: "#FDBA74" }} title="Таймер сразу дойдёт до нуля">
                  <TimerOff size={16} /> Таймер → 0
                </button>
                <div style={{ gridColumn: "1 / -1", fontSize: 12, fontWeight: 900, opacity: 0.7 }}>
                  Авто-выбор за «зависшего» Решалу{deciderLost ? " (не на связи!)" : ""}:
                </div>
                <button className="comic-btn" type="button" onClick={() => auto("success")} style={{ ...BTN, background: "#86EFAC", gridColumn: "1 / -1" }}>
                  ✅ Авто: спасти всех
                </button>
                <button className="comic-btn" type="button" onClick={() => auto("betrayal")} style={{ ...BTN, background: "#FDBA74", gridColumn: "1 / -1" }}>
                  😈 Авто: слить {accName(p1)}
                </button>
                <button className="comic-btn" type="button" onClick={() => auto("fail")} style={{ ...BTN, background: "#FCA5A5", gridColumn: "1 / -1" }}>
                  💀 Авто: провал по таймеру
                </button>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <button className="comic-btn" type="button" onClick={() => socket.emit("host:restart", { keepPlayers: true })} style={{ ...BTN, background: "#FFFBF2" }}>
                <RotateCcw size={15} /> Рестарт (те же)
              </button>
              <button className="comic-btn" type="button" onClick={() => socket.emit("host:restart", { keepPlayers: false })} style={{ ...BTN, background: "#FEE2E2" }}>
                <RotateCcw size={15} /> Полный сброс
              </button>
            </div>

            <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", lineHeight: 1.45 }}>
              Игроков: {state.players.length} • живых: {state.players.filter((p) => p.alive).length}
              <br />
              Горячие клавиши: <b>Пробел</b> — дальше • <b>P</b> — пауза • <b>S</b> — таймер → 0 • <b>M</b> — звук
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
