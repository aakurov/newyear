import React, { useEffect, useState } from "react";
import { CHARACTERS, ROUNDS } from "../../shared/roster";
import type { PlayerState } from "../../shared/types";
import { socket, useGameState } from "../lib/socket";
import { sfxFail, sfxPop, sfxSuccess, sfxTick } from "../lib/sfx";
import CartoonStage from "../components/CartoonStage";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Bot,
  Settings,
  X,
  Trophy,
  Skull,
  Volume2,
  VolumeX
} from "lucide-react";

function AvatarBadge({
  photoUrl,
  name,
  accent,
  alive = true,
  size = 76,
  highlight = false
}: {
  photoUrl: string;
  name: string;
  accent: string;
  alive?: boolean;
  size?: number;
  highlight?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        opacity: alive ? 1 : 0.45,
        filter: alive ? "none" : "grayscale(0.95)",
        transition: "opacity 220ms var(--ease-out), transform 220ms var(--ease-out)",
        transform: highlight ? "scale(1.08)" : "scale(1)"
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          border: `4px solid ${highlight ? "#F59E0B" : "#1E2430"}`,
          boxShadow: highlight ? "0 0 0 4px #FEF08A, 0 5px 0 #1E2430" : "0 4px 0 #1E2430",
          overflow: "hidden",
          background: accent,
          position: "relative"
        }}
      >
        <img
          src={photoUrl}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 20%" }}
        />
        {!alive && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(30,36,48,0.62)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FCA5A5",
              fontWeight: 900,
              fontSize: size * 0.36
            }}
          >
            ✕
          </div>
        )}
      </div>
      <span
        style={{
          background: "#FFFBF2",
          border: "2.5px solid #1E2430",
          borderRadius: 999,
          padding: "2px 10px",
          fontSize: 13,
          fontWeight: 900,
          whiteSpace: "nowrap",
          boxShadow: "0 2px 0 #1E2430"
        }}
      >
        {name}
      </span>
    </div>
  );
}

export default function HostScreen() {
  const { state } = useGameState();
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [muted, setMuted] = useState(false);

  // Fetch QR when joinUrl changes
  useEffect(() => {
    if (!state?.joinUrl) return;
    setCustomUrl(state.joinUrl);
    fetch(`/api/qr?url=${encodeURIComponent(state.joinUrl)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.dataUrl) setQrDataUrl(d.dataUrl);
      })
      .catch(() => {});
  }, [state?.joinUrl]);

  // Sound cues on phase/timer changes
  useEffect(() => {
    if (muted || !state) return;
    if (state.phase === "outcome") {
      if (state.lastOutcome?.type === "success") sfxSuccess();
      else sfxFail();
    } else if (state.phase === "finale") {
      sfxSuccess();
    } else if (state.phase === "round" && state.timerLeft <= 5 && state.timerLeft > 0) {
      sfxTick();
    }
  }, [state?.phase, state?.timerLeft, state?.lastOutcome?.type, muted]);

  if (!state) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#FFFBF2", fontSize: 28, fontWeight: 900 }}>
        Подключаемся к серверу игры...
      </div>
    );
  }

  const decider = state.players.find((p) => p.playerId === state.deciderId);
  const p1 = state.players.find((p) => p.playerId === state.target1Id);
  const p2 = state.players.find((p) => p.playerId === state.target2Id);
  const nikita = state.players.find((p) => p.characterId === "nikita");
  const nikitaOnRemote = nikita ? !nikita.alive : false;

  const findPlayerByChar = (cid: string): PlayerState | undefined =>
    state.players.find((p) => p.characterId === cid);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        position: "relative",
        overflow: "hidden",
        background: "#1E293B",
        display: "flex",
        flexDirection: "column"
      }}
    >
      {/* Floating live reactions from phones */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 40, overflow: "hidden" }}>
        {state.reactions.map((r) => (
          <div
            key={r.id}
            className="anim-shout"
            style={{
              position: "absolute",
              left: `${r.xPercent}%`,
              bottom: 130,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#FFFBF2",
              border: "3px solid #1E2430",
              borderRadius: 999,
              padding: "6px 16px 6px 8px",
              boxShadow: "0 4px 0 #1E2430",
              fontWeight: 900,
              fontSize: 18
            }}
          >
            <img
              src={r.senderPhoto}
              alt={r.senderName}
              style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover", border: "2px solid #1E2430" }}
            />
            <span>{r.senderName}:</span>
            <span style={{ color: "#EA580C" }}>{r.text}</span>
          </div>
        ))}
      </div>

      {/* Host Admin Drawer Toggle */}
      <div style={{ position: "absolute", top: 16, left: 16, zIndex: 50, display: "flex", gap: 8 }}>
        <button
          className="comic-btn"
          onClick={() => {
            sfxPop();
            setDrawerOpen((v) => !v);
          }}
          style={{ background: "#FFFBF2", padding: "8px 14px", fontSize: 14 }}
        >
          <Settings size={18} /> Пульт ведущего
        </button>
        <button
          className="comic-btn"
          onClick={() => setMuted((m) => !m)}
          style={{ background: "#FFFBF2", padding: "8px 12px" }}
          title="Звук"
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* Collapsible Host Admin Drawer */}
      {drawerOpen && (
        <div
          className="comic-card anim-pop"
          style={{
            position: "absolute",
            top: 68,
            left: 16,
            zIndex: 60,
            width: 340,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 17 }}>🎛️ Пульт ведущего (Ресторан)</strong>
            <button onClick={() => setDrawerOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 12, fontWeight: 800, opacity: 0.75 }}>Ссылка для QR-кода (туннель / Wi-Fi):</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                style={{
                  flex: 1,
                  padding: "6px 10px",
                  border: "2.5px solid #1E2430",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700
                }}
              />
              <button
                className="comic-btn"
                onClick={() => socket.emit("host:setJoinUrl", customUrl)}
                style={{ background: "#F59E0B", padding: "6px 10px", fontSize: 12 }}
              >
                OK
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {state.phase === "lobby" && (
              <>
                <button
                  className="comic-btn"
                  onClick={() => socket.emit("host:addBots")}
                  style={{ background: "#E0E7FF", padding: "10px 8px", fontSize: 13 }}
                >
                  <Bot size={16} /> + Боты (тест)
                </button>
                <button
                  className="comic-btn"
                  disabled={state.players.length < 2}
                  onClick={() => {
                    socket.emit("host:startGame");
                    setDrawerOpen(false);
                  }}
                  style={{ background: "#22C55E", color: "#fff", padding: "10px 8px", fontSize: 13 }}
                >
                  <Play size={16} /> В ПРОД!
                </button>
              </>
            )}

            {(state.phase === "intro" || state.phase === "map" || state.phase === "outcome") && (
              <button
                className="comic-btn"
                onClick={() => socket.emit("host:nextStep")}
                style={{ gridColumn: "1 / -1", background: "#22C55E", color: "#fff", padding: "10px", fontSize: 14 }}
              >
                <SkipForward size={16} /> Следующий шаг
              </button>
            )}

            {state.phase === "round" && (
              <>
                <button
                  className="comic-btn"
                  onClick={() => socket.emit("host:togglePause")}
                  style={{ background: "#FDE047", padding: "10px", fontSize: 13 }}
                >
                  {state.paused ? <Play size={16} /> : <Pause size={16} />} {state.paused ? "Продолжить" : "Пауза"}
                </button>
                <button
                  className="comic-btn"
                  onClick={() => socket.emit("host:forceResolve", "success")}
                  style={{ background: "#86EFAC", padding: "10px", fontSize: 12 }}
                >
                  Авто: Спасти
                </button>
                <button
                  className="comic-btn"
                  onClick={() => socket.emit("host:forceResolve", "betrayal")}
                  style={{ background: "#FDBA74", padding: "10px", fontSize: 12 }}
                >
                  Авто: Слить
                </button>
                <button
                  className="comic-btn"
                  onClick={() => socket.emit("host:forceResolve", "fail")}
                  style={{ background: "#FCA5A5", padding: "10px", fontSize: 12 }}
                >
                  Авто: Провал
                </button>
              </>
            )}

            <button
              className="comic-btn"
              onClick={() => socket.emit("host:restart", { keepPlayers: true })}
              style={{ background: "#FFFBF2", padding: "9px", fontSize: 12 }}
            >
              <RotateCcw size={15} /> Рестарт (те же)
            </button>
            <button
              className="comic-btn"
              onClick={() => socket.emit("host:restart", { keepPlayers: false })}
              style={{ background: "#FEE2E2", padding: "9px", fontSize: 12 }}
            >
              <RotateCcw size={15} /> Полный сброс
            </button>
          </div>
        </div>
      )}

      {/* ==================== PHASE 1: LOBBY ==================== */}
      {state.phase === "lobby" && (
        <div
          style={{
            flex: 1,
            position: "relative",
            backgroundImage: "linear-gradient(180deg, rgba(20,25,35,0.12), rgba(20,25,35,0.28)), url('/assets/bg_lobby.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "24px 36px 22px"
          }}
        >

          {/* Top Title Banner */}
          <div style={{ display: "flex", justifyContent: "center", position: "relative", zIndex: 10 }}>
            <div
              className="comic-card anim-pop"
              style={{
                background: "linear-gradient(180deg, #FCD34D 0%, #F59E0B 100%)",
                padding: "10px 44px",
                textAlign: "center"
              }}
            >
              <h1 style={{ margin: 0, fontSize: "clamp(26px, 3.4vw, 46px)", fontWeight: 900, letterSpacing: "0.02em" }}>
                ОХОТА ЗА АКТАМИ ФГИС ТП
              </h1>
              <div style={{ fontSize: 15, fontWeight: 800, opacity: 0.9 }}>
                Корпоративный IT-квест • Выбери себя на телефоне!
              </div>
            </div>
          </div>

          {/* Center: QR card on the right */}
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", paddingRight: 12, position: "relative", zIndex: 10 }}>
            <div
              className="comic-card anim-pop"
              style={{
                width: 310,
                padding: 18,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                textAlign: "center"
              }}
            >
              <div style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.15 }}>ПОДКЛЮЧАЙСЯ С ТЕЛЕФОНА!</div>
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR для входа"
                  style={{ width: 210, height: 210, borderRadius: 12, border: "3px solid #1E2430" }}
                />
              ) : (
                <div style={{ width: 210, height: 210, display: "grid", placeItems: "center" }}>Генерация QR...</div>
              )}
              <div style={{ fontSize: 12, fontWeight: 800, color: "#475569", wordBreak: "break-all" }}>
                {state.joinUrl}
              </div>
              <button
                className="comic-btn"
                disabled={state.players.length < 2}
                onClick={() => {
                  sfxPop();
                  socket.emit("host:startGame");
                }}
                style={{
                  width: "100%",
                  background: state.players.length >= 2 ? "#22C55E" : "#CBD5E1",
                  color: state.players.length >= 2 ? "#fff" : "#475569",
                  padding: "11px 16px",
                  fontSize: 19,
                  marginTop: 2
                }}
              >
                <Play size={20} /> В ПРОД! ({state.players.length}/8)
              </button>
            </div>
          </div>

          {/* Bottom Bar: All 8 team member slots */}
          <div
            className="comic-card"
            style={{
              position: "relative",
              zIndex: 10,
              padding: "12px 22px",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              background: "rgba(255, 251, 242, 0.95)"
            }}
          >
            {CHARACTERS.map((c) => {
              const joined = findPlayerByChar(c.id);
              return (
                <div
                  key={c.id}
                  style={{
                    opacity: joined ? 1 : 0.42,
                    transform: joined ? "translateY(-4px)" : "none",
                    transition: "opacity 220ms var(--ease-out), transform 220ms var(--ease-out)"
                  }}
                >
                  <AvatarBadge
                    photoUrl={c.photoUrl}
                    name={joined ? `${c.shortName} ✓` : c.shortName}
                    accent={c.accent}
                    highlight={Boolean(joined)}
                    size={70}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== PHASE 2: INTRO ==================== */}
      {state.phase === "intro" && (
        <div
          style={{
            flex: 1,
            background: "linear-gradient(180deg, #8CD3F8 0%, #C7ECFF 52%, #7CC46B 52%, #5AA84D 100%)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "48px 40px 36px"
          }}
        >
          <div className="comic-card anim-pop" style={{ padding: "10px 34px", background: "#FCD34D", fontSize: 28, fontWeight: 900 }}>
            {state.introStep === 0 && "АКТ 0: ПОЧТИ СДАЛИ ФГИС ТП!"}
            {state.introStep === 1 && "ТРЕВОГА! МИСТЕР МУЛЯЖ В ОФИСЕ!"}
            {state.introStep === 2 && "ЗАЛ, ВАШ ВЫХОД!"}
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 60, maxWidth: 1100, height: 340 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <img
                src={state.introStep === 0 ? "/assets/anim/nikita_idle.webp" : "/assets/anim/nikita_panic.webp"}
                alt="Никита"
                style={{ height: 300, width: "auto", objectFit: "contain", filter: "drop-shadow(0 10px 0 rgba(30,36,48,0.22))" }}
              />
              <div className="comic-card" style={{ padding: "4px 18px", fontWeight: 900, fontSize: 18, marginTop: -8 }}>
                НИКИТА ({`{ГОСТ ОН}`})
              </div>
            </div>

            {state.introStep >= 1 && (
              <div className="anim-pop" style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <img
                  src="/assets/anim/mulyazh_steal.webp"
                  alt="Мистер Муляж"
                  style={{ height: 310, width: "auto", objectFit: "contain", filter: "drop-shadow(0 10px 0 rgba(30,36,48,0.22))" }}
                />
                <div className="comic-card" style={{ padding: "4px 18px", fontWeight: 900, fontSize: 18, background: "#F3E8FF", color: "#6D28D9", marginTop: -8 }}>
                  МИСТЕР МУЛЯЖ («НЕ ПО ГОСТУ!»)
                </div>
              </div>
            )}
          </div>

          <div
            className="comic-card anim-pop"
            style={{
              width: "100%",
              maxWidth: 1080,
              padding: "22px 30px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.3 }}>
              {state.introStep === 0 &&
                "Никита: «Ребята, привет! Мы почти сдали ФГИС ТП! Осталось только загрузить подписанные акты…»"}
              {state.introStep === 1 &&
                "Мистер Муляж: «ХА-ХА! Я переписал вам фронтенд на костылях и забрал акты! Пройдите мой бесячий UX, если выживете!»"}
              {state.introStep === 2 &&
                "Никита: «Ребята, кричим все вместе рестораном: МУЛЯЖ, НЕ ДЕПЛОЙ!! … Поздно, он уже в мастере! Погнали за ним!»"}
            </div>
            <button
              className="comic-btn"
              onClick={() => {
                sfxPop();
                socket.emit("host:nextStep");
              }}
              style={{ background: "#22C55E", color: "#fff", padding: "16px 28px", fontSize: 22, whiteSpace: "nowrap" }}
            >
              {state.introStep < 2 ? "ДАЛЕЕ →" : "НА КАРТУ! 🗺️"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== PHASE 3: MAP ==================== */}
      {state.phase === "map" && (
        <div
          style={{
            flex: 1,
            background: "radial-gradient(circle at 50% 40%, #FEF3C7 0%, #D9F99D 55%, #86EFAC 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 36,
            padding: 40
          }}
        >
          <div className="comic-card anim-pop" style={{ padding: "14px 40px", background: "#FCD34D", fontSize: 38, fontWeight: 900 }}>
            🗺️ КАРТА ОХОТЫ ЗА АКТАМИ
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap", justifyContent: "center" }}>
            {([1, 2, 3, 4] as const).map((rId) => {
              const isCurrent = state.currentRound === rId;
              const isPast = (state.currentRound ?? 1) > rId;
              return (
                <div
                  key={rId}
                  className={`comic-card ${isCurrent ? "anim-bob" : ""}`}
                  style={{
                    width: 240,
                    padding: 20,
                    textAlign: "center",
                    background: isCurrent ? "#FEF08A" : isPast ? "#DCFCE7" : "#FFFBF2",
                    borderColor: isCurrent ? "#EA580C" : "#1E2430",
                    transform: isCurrent ? "scale(1.08)" : "scale(0.96)"
                  }}
                >
                  <div style={{ fontSize: 32, fontWeight: 900 }}>
                    {isPast ? "✅" : isCurrent ? "🔥" : "🔒"} Раунд {rId}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900, marginTop: 8 }}>{ROUNDS[rId].title}</div>
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: 24, fontWeight: 900, color: "#1E2430" }}>
            Готовьте телефоны… Врываемся в Раунд {state.currentRound}!
          </div>
        </div>
      )}

      {/* ==================== PHASE 4: ACTIVE ROUND ==================== */}
      {state.phase === "round" && state.roundMeta && (
        <div
          style={{
            flex: 1,
            backgroundImage: "linear-gradient(180deg, rgba(15,23,42,0.22), rgba(15,23,42,0.35)), url('/assets/bg_quest.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "20px 34px 24px"
          }}
        >
          {/* Top Bar: Progress Dots + Round Title + Timer */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingLeft: 170 }}>
            <div className="comic-card" style={{ padding: "8px 24px", background: "#FFFBF2", display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontWeight: 900, fontSize: 22 }}>{state.roundMeta.title}</span>
              <div style={{ display: "flex", gap: 8 }}>
                {[1, 2, 3, 4].map((dot) => (
                  <div
                    key={dot}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      border: "3px solid #1E2430",
                      background:
                        dot < (state.currentRound ?? 1)
                          ? "#22C55E"
                          : dot === state.currentRound
                            ? "#F59E0B"
                            : "#CBD5E1"
                    }}
                  />
                ))}
              </div>
            </div>

            <div
              className={`comic-card ${state.timerLeft <= 5 ? "anim-urgent" : ""}`}
              style={{
                padding: "10px 24px",
                background: state.timerLeft <= 5 ? "#FCA5A5" : "#FCD34D",
                fontSize: 34,
                fontWeight: 900,
                minWidth: 130,
                textAlign: "center"
              }}
            >
              ⏱ 0:{String(state.timerLeft).padStart(2, "0")}
            </div>
          </div>

          {/* Center Stage: Trapped Colleagues + Live IT Trap Telemetry + Decider Spotlight */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.35fr 1fr", gap: 24, alignItems: "center" }}>
            {/* Left: Trapped Colleagues */}
            <div className="comic-card anim-pop" style={{ padding: 18, textAlign: "center", background: "rgba(255,251,242,0.95)" }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#DC2626", marginBottom: 12 }}>🚨 В ЛОВУШКЕ МУЛЯЖА:</div>
              <div style={{ display: "flex", justifyContent: "center", gap: 18 }}>
                {p1 && <AvatarBadge photoUrl={p1.photoUrl} name={p1.shortName} accent={p1.accent} size={88} />}
                {p2 && p2.playerId !== p1?.playerId && (
                  <AvatarBadge photoUrl={p2.photoUrl} name={p2.shortName} accent={p2.accent} size={88} />
                )}
              </div>
            </div>

            {/* Center: Live Mirror of the Bad-UI Progress! */}
            <div
              className="comic-card anim-pop"
              style={{
                padding: 24,
                textAlign: "center",
                background: "#FFFBF2",
                display: "flex",
                flexDirection: "column",
                gap: 14
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>
                <img
                  src="/assets/anim/mulyazh_steal.webp"
                  alt="Мистер Муляж"
                  style={{ height: 112, width: "auto", objectFit: "contain" }}
                />
                <div style={{ fontSize: 16, fontWeight: 900, color: "#7C3AED", textAlign: "left" }}>
                  😈 Мистер Муляж: «{state.roundMeta.mulyazhTaunt}»
                </div>
              </div>

              {state.currentRound === 1 && (
                <div style={{ background: "#EFF6FF", border: "3px solid #1E2430", borderRadius: 16, padding: 16 }}>
                  <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>📅 Поймано синих крестиков [×]:</div>
                  <div style={{ fontSize: 44, fontWeight: 900, color: "#2563EB" }}>
                    {state.liveProgress.r1Clicks} / 3
                  </div>
                </div>
              )}

              {state.currentRound === 2 && (
                <div style={{ background: "#F5F3FF", border: "3px solid #1E2430", borderRadius: 16, padding: 16 }}>
                  <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>🤖 Капча ФГИС ТП:</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#6D28D9" }}>
                    Выбрано плиток: {state.liveProgress.r2SelectedCount} / 2
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, opacity: 0.8, marginTop: 4 }}>
                    Зал, подсказывайте: на чём держится весь прод?!
                  </div>
                </div>
              )}

              {state.currentRound === 3 && (
                <div style={{ background: "#FEF2F2", border: "3px solid #1E2430", borderRadius: 16, padding: 16 }}>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#DC2626" }}>⚠️ DROP DATABASE • Цель: ровно 13</div>
                  <div style={{ fontSize: 54, fontWeight: 900, color: state.liveProgress.r3Value === 13 ? "#16A34A" : "#1E2430" }}>
                    {state.liveProgress.r3Value}
                  </div>
                </div>
              )}

              {state.currentRound === 4 && (
                <div style={{ background: "#FFFBEB", border: "3px solid #1E2430", borderRadius: 16, padding: 16 }}>
                  <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 10 }}>📜 Прогресс чтения Регламента ИБ:</div>
                  <div style={{ width: "100%", height: 28, background: "#E2E8F0", border: "3px solid #1E2430", borderRadius: 999, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${Math.min(100, state.liveProgress.r4ScrollPct)}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #F59E0B, #22C55E)",
                        transition: "width 120ms linear"
                      }}
                    />
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 900, marginTop: 6 }}>{state.liveProgress.r4ScrollPct}%</div>
                </div>
              )}
            </div>

            {/* Right: Decider Spotlight */}
            <div className="comic-card anim-pop" style={{ padding: 18, textAlign: "center", background: "#FEF9C3" }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: "#B45309", marginBottom: 12 }}>⚡ РЕШАЛА РАУНДА:</div>
              <div style={{ display: "flex", justifyContent: "center" }}>
                {decider && <AvatarBadge photoUrl={decider.photoUrl} name={decider.shortName} accent={decider.accent} highlight size={94} />}
              </div>
              <div style={{ marginTop: 8, fontSize: 14, fontWeight: 800 }}>Смотри в телефон!</div>
            </div>
          </div>

          {/* Bottom Dialogue Box (Dora Style!) */}
          <div
            className="comic-card"
            style={{
              padding: "14px 24px",
              display: "flex",
              alignItems: "center",
              gap: 18,
              background: "rgba(255,251,242,0.97)"
            }}
          >
            <img
              src="/assets/photos/nikita.jpg"
              alt="Никита"
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                objectFit: "cover",
                objectPosition: "center 20%",
                border: "3.5px solid #1E2430",
                filter: nikitaOnRemote ? "grayscale(0.9)" : "none"
              }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    background: nikitaOnRemote ? "#64748B" : "#2563EB",
                    color: "#fff",
                    padding: "2px 12px",
                    borderRadius: 999,
                    fontWeight: 900,
                    fontSize: 14,
                    border: "2px solid #1E2430"
                  }}
                >
                  {nikitaOnRemote ? "НИКИТА (ВЕЩАЕТ С УДАЛЁНКИ 👻)" : "НИКИТА"}
                </span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#64748B" }}>
                  Живых героев: {state.players.filter((p) => p.alive).length} из {state.players.length}
                </span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, marginTop: 4 }}>{state.roundMeta.hostPrompt}</div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PHASE 5: OUTCOME ==================== */}
      {state.phase === "outcome" && state.lastOutcome && (
        <div
          style={{
            flex: 1,
            background:
              state.lastOutcome.type === "success"
                ? "linear-gradient(135deg, #22C55E 0%, #15803D 100%)"
                : state.lastOutcome.type === "betrayal"
                  ? "linear-gradient(135deg, #F97316 0%, #9A3412 100%)"
                  : "linear-gradient(135deg, #EF4444 0%, #991B1B 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 40,
            gap: 24
          }}
        >
          <div className="comic-card anim-pop" style={{ maxWidth: 940, width: "100%", padding: 32, textAlign: "center", position: "relative", overflow: "hidden" }}>
            {state.lastOutcome.eliminatedPlayerId ? (
              <div style={{ position: "relative", height: 150, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
                {/* Spinning Vortex of Calls & Stamps */}
                <svg className="anim-vortex" viewBox="0 0 180 180" style={{ width: 150, height: 150, position: "absolute" }}>
                  <circle cx="90" cy="90" r="78" fill="#E0F2FE" stroke="#1E2430" strokeWidth="5" strokeDasharray="18 12" />
                  <circle cx="90" cy="90" r="54" fill="#BAE6FD" stroke="#2563EB" strokeWidth="5" strokeDasharray="14 10" />
                  <circle cx="90" cy="90" r="28" fill="#1E293B" stroke="#1E2430" strokeWidth="4" />
                </svg>
                {(() => {
                  const elim = state.players.find((p) => p.playerId === state.lastOutcome?.eliminatedPlayerId);
                  if (!elim) return null;
                  return (
                    <div className="anim-sucked" style={{ position: "relative", zIndex: 2 }}>
                      <img
                        src={elim.photoUrl}
                        alt={elim.shortName}
                        style={{
                          width: 92,
                          height: 92,
                          borderRadius: "50%",
                          objectFit: "cover",
                          border: "4px solid #DC2626",
                          boxShadow: "0 6px 0 #1E2430"
                        }}
                      />
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div style={{ fontSize: 64, marginBottom: 8 }}>🎉</div>
            )}
            <h2 style={{ margin: 0, fontSize: 40, fontWeight: 900 }}>{state.lastOutcome.headline}</h2>
            <p style={{ fontSize: 24, fontWeight: 800, color: "#334155", margin: "16px 0 24px" }}>
              {state.lastOutcome.description}
            </p>

            {/* Alive Roster Strip */}
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
              {state.players.map((p) => (
                <AvatarBadge key={p.playerId} photoUrl={p.photoUrl} name={p.shortName} accent={p.accent} alive={p.alive} size={68} />
              ))}
            </div>

            <button
              className="comic-btn"
              onClick={() => socket.emit("host:nextStep")}
              style={{ background: "#FCD34D", padding: "14px 32px", fontSize: 20 }}
            >
              ДАЛЬШЕ →
            </button>
          </div>
        </div>
      )}

      {/* ==================== PHASE 6: FINALE ==================== */}
      {state.phase === "finale" && state.finale && (
        <div
          style={{
            flex: 1,
            position: "relative",
            backgroundImage: "linear-gradient(180deg, rgba(254,240,138,0.82), rgba(134,239,172,0.88)), url('/assets/bg_lobby.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "24px 36px"
          }}
        >
          <CartoonStage showLobbyActors={false} showConfetti={true} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24, width: "100%", maxWidth: 1160, position: "relative", zIndex: 10 }}>
            <img
              src="/assets/anim/nikita_victory.webp"
              alt="Никита победил"
              style={{ height: 175, width: "auto", objectFit: "contain", filter: "drop-shadow(0 8px 0 rgba(30,36,48,0.18))" }}
            />
            <div className="comic-card anim-pop" style={{ padding: "14px 32px", background: "#FFFBF2", textAlign: "center", flex: 1 }}>
              <div style={{ fontSize: 34, fontWeight: 900, color: "#15803D" }}>🏆 {state.finale.headline}</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: "#334155", marginTop: 4 }}>{state.finale.description}</div>
            </div>
            <img
              src="/assets/anim/mulyazh_caught.webp"
              alt="Муляж попался"
              style={{ height: 175, width: "auto", objectFit: "contain", filter: "drop-shadow(0 8px 0 rgba(30,36,48,0.18))" }}
            />
          </div>

          {/* Survivors (Prize Winners!) */}
          <div className="comic-card anim-pop" style={{ padding: "20px 32px", width: "100%", maxWidth: 1080, textAlign: "center", position: "relative", zIndex: 10 }}>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#B45309", marginBottom: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <Trophy size={28} /> ВЫЖИВШИЕ ГЕРОИ (ПОЛУЧАЮТ ПРИЗ!):
            </div>
            <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 22 }}>
              {state.finale.survivors.length > 0 ? (
                state.finale.survivors.map((p) => (
                  <AvatarBadge key={p.playerId} photoUrl={p.photoUrl} name={p.name} accent={p.accent} highlight size={86} />
                ))
              ) : (
                <div style={{ fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
                  <Skull /> Все ушли на удалёнку — приз забирает Никита!
                </div>
              )}
            </div>
          </div>

          {/* Funny IT Awards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 16, width: "100%", maxWidth: 1080, position: "relative", zIndex: 10 }}>
            {state.finale.awards.map((a) => (
              <div key={a.title} className="comic-card anim-pop" style={{ padding: 14, display: "flex", alignItems: "center", gap: 12 }}>
                <img
                  src={a.winnerPhoto}
                  alt={a.winnerName}
                  style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", border: "3px solid #1E2430" }}
                />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 900 }}>
                    {a.emoji} {a.title}
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: "#2563EB" }}>{a.winnerName}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#475569" }}>{a.reason}</div>
                </div>
              </div>
            ))}
          </div>

          <button
            className="comic-btn"
            onClick={() => socket.emit("host:restart", { keepPlayers: true })}
            style={{ background: "#22C55E", color: "#fff", padding: "14px 36px", fontSize: 22, position: "relative", zIndex: 10 }}
          >
            <RotateCcw size={22} /> СЫГРАТЬ РЕВАНШ!
          </button>
        </div>
      )}
    </div>
  );
}
