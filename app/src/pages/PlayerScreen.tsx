import React, { useEffect, useMemo, useRef, useState } from "react";
import { CHARACTERS, SHOUT_PRESETS } from "../../shared/roster";
import type { CharacterId } from "../../shared/types";
import { socket, useGameState } from "../lib/socket";
import { sfxFail, sfxPop, sfxSuccess } from "../lib/sfx";

function getOrCreatePlayerId(): string {
  const key = "fgis_tp_player_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

const CAPTCHA_TILES = [
  { id: "crutch", emoji: "🩼", label: "Костыль", valid: true },
  { id: "pelmen", emoji: "🥟", label: "Пельмень", valid: false },
  { id: "cup", emoji: "☕", label: "Чашка Макса", valid: true },
  { id: "leaf", emoji: "🌿", label: "Подорожник", valid: true },
  { id: "bsod", emoji: "💻", label: "Синий экран", valid: false },
  { id: "cat", emoji: "🐱", label: "Кот в худи", valid: false },
  { id: "stamp", emoji: "🔴", label: "Печать", valid: false },
  { id: "printer", emoji: "🖨️", label: "Принтер", valid: false },
  { id: "doc", emoji: "📄", label: "финал_2.docx", valid: false }
];

const IB_PARAGRAPHS = [
  "п. 1.1. Сотрудник обязан проверять наличие актов ФГИС ТП под подушкой перед сном.",
  "п. 2.4. Запрещено смотреть на экран монитора без антибликового бейджа {ГОСТ ОН}.",
  "п. 3.8. Пароль должен содержать 14 символов, фазу Луны и имя кота системного администратора.",
  "п. 4.12. При обнаружении Мистера Муляжа немедленно громко крикнуть «МУЛЯЖ, НЕ ДЕПЛОЙ!».",
  "п. 5.0. Белую чайную чашку Макса разрешено хранить только в сейфе 1-го класса защиты.",
  "п. 6.6. Любой созвон длиннее 5 минут автоматически переводится в категорию «Вечный дейлик».",
  "п. 7.3. Деплой в пятницу после 17:00 приравнивается к добровольному уходу на удалёнку.",
  "п. 8.9. Запрещено писать в чат «у меня локально всё работает» без нотариальной доверенности.",
  "п. 9.1. Янтарные очки Дениса сертифицированы как средство защиты от выгорания.",
  "п. 10.5. Все правки шрифтов согласовываются в трёх экземплярах синей ручкой.",
  "п. 11.2. Если сервер упал, сначала приложите подорожник, затем костыль, и только потом перезагрузите.",
  "п. 12.8. Файл «Акт_финал_финал_ТОЧНО.docx» признан объектом культурного наследия.",
  "п. 14.3. Наушник Андрея обеспечивает защищённый VPN-канал с руководством.",
  "п. 16.0. Сотрудник, дочитавший до этого пункта, официально не является нейросетью.",
  "п. 19.7. Мистер Муляж занесён в чёрный список за футболку с надписью «НЕ ПО ГОСТУ!».",
  "п. 24.4. При попытке закрыть окно календаря крестик имеет законное право убежать.",
  "п. 31.1. Ошибка 418 «Я чайник» является штатным режимом работы в период сдачи актов.",
  "п. 38.6. До конца регламента осталось совсем чуть-чуть — не сдавайся!",
  "п. 42.0. Поздравляем! Вы почти добрались до заветной кнопки согласования.",
  "п. 47.99. ФИНАЛЬНЫЙ ПУНКТ: Нажимай кнопку ниже и забирай подписанные акты ФГИС ТП!"
];

export default function PlayerScreen() {
  const { state, connected } = useGameState();
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<CharacterId | null>(null);
  const [shoutCooldown, setShoutCooldown] = useState(false);

  // Dismiss any lingering iOS Safari keyboard on mount
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  // Round 1 state: runaway close button
  const [r1Clicks, setR1Clicks] = useState(0);
  const [r1Pos, setR1Pos] = useState<{ top: number; left: number }>({ top: 14, left: 78 });
  const [r1FakeMsg, setR1FakeMsg] = useState<string | null>(null);

  // Round 2 state: captcha
  const [r2Selected, setR2Selected] = useState<string[]>([]);

  // Round 3 state: cursed calculator
  const [r3Val, setR3Val] = useState(0);
  const [r3Flash, setR3Flash] = useState<string | null>(null);

  // Round 4 state: IB scroll race
  const [r4Pct, setR4Pct] = useState(0);
  const [r4TrapMsg, setR4TrapMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto-reconnect on socket connect
  useEffect(() => {
    if (!connected) return;
    socket.emit("player:reconnect", { playerId });
  }, [connected, playerId]);

  // Reset local mini-game state whenever round changes
  useEffect(() => {
    setR1Clicks(0);
    setR1Pos({ top: 14, left: 78 });
    setR1FakeMsg(null);
    setR2Selected([]);
    setR3Val(0);
    setR3Flash(null);
    setR4Pct(0);
    setR4TrapMsg(null);
  }, [state?.currentRound, state?.phase]);

  if (!state) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#FFFBF2", padding: 24, textAlign: "center" }}>
        <h2>Подключаемся к игре...</h2>
      </div>
    );
  }

  const me = state.players.find((p) => p.playerId === playerId);
  const isDecider = state.phase === "round" && state.deciderId === playerId;
  const p1 = state.players.find((p) => p.playerId === state.target1Id);
  const p2 = state.players.find((p) => p.playerId === state.target2Id);
  const p1Name = p1?.shortName ?? "коллегу";

  const handleJoin = (characterId: CharacterId) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    sfxPop();
    setJoinError(null);
    setJoiningId(characterId);
    socket.emit("player:join", { playerId, characterId }, (resp: { ok: boolean; error?: string }) => {
      setJoiningId(null);
      if (!resp.ok) {
        setJoinError(resp.error || "Не удалось выбрать персонажа");
      }
    });
  };

  const handleShout = (text: string) => {
    if (shoutCooldown) return;
    sfxPop();
    socket.emit("player:shout", { text });
    setShoutCooldown(true);
    setTimeout(() => setShoutCooldown(false), 1200);
  };

  // ==================== CHARACTER PICKER ====================
  if (!me) {
    return (
      <div
        onClick={() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }}
        style={{
          minHeight: "100dvh",
          background: "linear-gradient(180deg, #60A5FA 0%, #93C5FD 40%, #86EFAC 100%)",
          padding: "12px 12px calc(120px + env(safe-area-inset-bottom))",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10
        }}
      >
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 460, padding: "10px 14px", textAlign: "center", background: "#FCD34D" }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>ОХОТА ЗА АКТАМИ ФГИС ТП</h1>
          <div style={{ fontSize: 13, fontWeight: 800, marginTop: 2 }}>
            Выбери себя! • {connected ? "🟢 На связи" : "🟡 Подключение..."}
          </div>
        </div>

        {joinError && (
          <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 460, padding: 10, background: "#FEE2E2", color: "#B91C1C", fontWeight: 900, textAlign: "center", fontSize: 14 }}>
            {joinError}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, width: "100%", maxWidth: 460 }}>
          {CHARACTERS.map((c) => {
            const taken = state.players.find((p) => p.characterId === c.id && p.connected && !p.isBot);
            const isJoining = joiningId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                className="comic-btn"
                disabled={Boolean(taken) || !connected}
                onClick={() => handleJoin(c.id)}
                style={{
                  background: isJoining ? "#FEF08A" : taken ? "#E2E8F0" : "#FFFBF2",
                  padding: "10px 8px",
                  flexDirection: "column",
                  gap: 5,
                  color: "#1E2430"
                }}
              >
                <img
                  src={c.photoUrl}
                  alt={c.name}
                  loading="eager"
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    objectFit: "cover",
                    objectPosition: "center 20%",
                    border: `3px solid ${taken ? "#94A3B8" : c.accent}`
                  }}
                />
                <div style={{ fontSize: 15, fontWeight: 900 }}>{isJoining ? "Входим..." : c.shortName}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#64748B", lineHeight: 1.15 }}>
                  {taken ? "Уже занят" : c.roleTitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== HEADER BAR FOR JOINED PLAYER ====================
  const headerBar = (
    <div
      className="comic-card"
      style={{
        width: "100%",
        maxWidth: 480,
        padding: "10px 14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img
          src={me.photoUrl}
          alt={me.name}
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            objectFit: "cover",
            border: "3px solid #1E2430",
            filter: me.alive ? "none" : "grayscale(1)"
          }}
        />
        <div>
          <div style={{ fontWeight: 900, fontSize: 16 }}>{me.shortName}</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: me.alive ? "#16A34A" : "#DC2626" }}>
            {me.alive ? "🟢 В игре" : "👻 На удалёнке"}
          </div>
        </div>
      </div>
      {state.phase === "round" && (
        <div
          className={state.timerLeft <= 5 ? "anim-urgent" : ""}
          style={{
            background: state.timerLeft <= 5 ? "#FCA5A5" : "#FCD34D",
            border: "2.5px solid #1E2430",
            borderRadius: 12,
            padding: "4px 12px",
            fontWeight: 900,
            fontSize: 20
          }}
        >
          ⏱ 0:{String(state.timerLeft).padStart(2, "0")}
        </div>
      )}
    </div>
  );

  // ==================== DECIDER MINI-GAMES ====================
  const renderDeciderGame = () => {
    // ROUND 1: Runaway Call Invite [×]
    if (state.currentRound === 1) {
      const handleRealClose = () => {
        sfxPop();
        const next = r1Clicks + 1;
        setR1Clicks(next);
        socket.emit("round:progress", { r1Clicks: next });
        if (next >= 3) {
          sfxSuccess();
          socket.emit("round:resolve", { result: "success" });
        } else {
          // Jump to a new position!
          const spots = [
            { top: 64, left: 10 },
            { top: 22, left: 14 },
            { top: 58, left: 74 },
            { top: 12, left: 52 }
          ];
          const pick = spots[Math.floor(Math.random() * spots.length)];
          setR1Pos(pick);
        }
      };

      return (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 18, fontWeight: 900, color: "#2563EB", textAlign: "center" }}>
            📅 Поймай СИНИЙ крестик [×]: {r1Clicks} / 3
          </div>

          <div
            style={{
              position: "relative",
              height: 230,
              background: "#EFF6FF",
              border: "3px solid #1E2430",
              borderRadius: 16,
              overflow: "hidden",
              padding: 14
            }}
          >
            {/* Fake calendar popups */}
            <div style={{ background: "#fff", border: "2.5px solid #1E2430", borderRadius: 12, padding: "10px 12px", marginBottom: 10, position: "relative" }}>
              <div style={{ fontWeight: 900, fontSize: 14 }}>📞 Срочный дейлик в 18:59</div>
              <div style={{ fontSize: 12, color: "#64748B", fontWeight: 700 }}>Повестка: «Обсудить, нужен ли созвон»</div>
              <button
                onClick={() => {
                  sfxFail();
                  setR1FakeMsg("Это фейковый серый крестик! Ищи СИНИЙ!");
                }}
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  background: "#CBD5E1",
                  border: "2px solid #1E2430",
                  borderRadius: 8,
                  width: 30,
                  height: 30,
                  fontWeight: 900,
                  cursor: "pointer"
                }}
              >
                ×
              </button>
            </div>

            <div style={{ background: "#fff", border: "2.5px solid #1E2430", borderRadius: 12, padding: "10px 12px", position: "relative" }}>
              <div style={{ fontWeight: 900, fontSize: 14 }}>🔥 Быстрый вопрос (на 2 часа)</div>
              <div style={{ fontSize: 12, color: "#64748B", fontWeight: 700 }}>Организатор: Мистер Муляж</div>
              <button
                onClick={() => {
                  sfxFail();
                  setR1FakeMsg("Не тот! Жми именно на СИНИЙ [×]!");
                }}
                style={{
                  position: "absolute",
                  top: 6,
                  right: 6,
                  background: "#CBD5E1",
                  border: "2px solid #1E2430",
                  borderRadius: 8,
                  width: 30,
                  height: 30,
                  fontWeight: 900,
                  cursor: "pointer"
                }}
              >
                ×
              </button>
            </div>

            {/* THE REAL RUNAWAY BLUE [×] */}
            <button
              onClick={handleRealClose}
              className="comic-btn"
              style={{
                position: "absolute",
                top: `${r1Pos.top}%`,
                left: `${r1Pos.left}%`,
                width: 54,
                height: 54,
                borderRadius: 14,
                background: "#2563EB",
                color: "#fff",
                fontSize: 28,
                padding: 0,
                transition: "top 160ms var(--ease-out), left 160ms var(--ease-out)"
              }}
            >
              ×
            </button>
          </div>

          {r1FakeMsg && <div style={{ color: "#DC2626", fontWeight: 900, fontSize: 13, textAlign: "center" }}>{r1FakeMsg}</div>}

          <button
            className="comic-btn"
            onClick={() => {
              sfxFail();
              socket.emit("round:resolve", { result: "betrayal" });
            }}
            style={{ background: "#22C55E", color: "#fff", padding: "14px 12px", fontSize: 15 }}
          >
            😈 ПРИНЯТЬ И ДОБАВИТЬ {p1Name.toUpperCase()} В КОПИЮ
          </button>
        </div>
      );
    }

    // ROUND 2: Absurd 3x3 Captcha
    if (state.currentRound === 2) {
      const toggleTile = (id: string) => {
        sfxPop();
        setR2Selected((prev) => {
          const next = prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id];
          socket.emit("round:progress", { r2SelectedCount: next.length });
          return next;
        });
      };

      const checkCaptcha = () => {
        const hasCrutch = r2Selected.includes("crutch");
        const hasSupport = r2Selected.includes("leaf") || r2Selected.includes("cup");
        if (r2Selected.length === 2 && hasCrutch && hasSupport) {
          sfxSuccess();
          socket.emit("round:resolve", { result: "success" });
        } else {
          sfxFail();
          socket.emit("round:resolve", { result: "fail" });
        }
      };

      return (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 900, textAlign: "center" }}>
            🤖 Выбери 2 вещи, на которых держится прод ФГИС ТП:
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {CAPTCHA_TILES.map((t) => {
              const active = r2Selected.includes(t.id);
              return (
                <button
                  key={t.id}
                  className="comic-btn"
                  onClick={() => toggleTile(t.id)}
                  style={{
                    flexDirection: "column",
                    padding: "10px 4px",
                    gap: 4,
                    background: active ? "#FEF08A" : "#fff",
                    borderColor: active ? "#EA580C" : "#1E2430"
                  }}
                >
                  <span style={{ fontSize: 28 }}>{t.emoji}</span>
                  <span style={{ fontSize: 11, fontWeight: 900 }}>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            className="comic-btn"
            disabled={r2Selected.length !== 2}
            onClick={checkCaptcha}
            style={{ background: "#2563EB", color: "#fff", padding: "14px", fontSize: 17 }}
          >
            ✅ ПРОВЕРИТЬ ({r2Selected.length}/2)
          </button>

          <button
            className="comic-btn"
            onClick={() => {
              sfxFail();
              socket.emit("round:resolve", { result: "betrayal" });
            }}
            style={{ background: "#F97316", color: "#fff", padding: "12px", fontSize: 14 }}
          >
            😈 Подставить {p1Name} как бота и пройти
          </button>
        </div>
      );
    }

    // ROUND 3: Cursed Deploy Calculator (Target = 13)
    if (state.currentRound === 3) {
      const applyOp = (op: "+5" | "-2" | "x2") => {
        sfxPop();
        let next = r3Val;
        if (op === "+5") next += 5;
        else if (op === "-2") next = Math.max(0, next - 2);
        else next = next * 2;

        if (next > 20) {
          sfxFail();
          setR3Flash("💥 ПЕРЕБОР ВЫШЕ 20! СБРОС В 0!");
          next = 0;
        } else {
          setR3Flash(null);
        }

        setR3Val(next);
        socket.emit("round:progress", { r3Value: next });

        if (next === 13) {
          sfxSuccess();
          socket.emit("round:resolve", { result: "success" });
        }
      };

      return (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 16, fontWeight: 900, color: "#DC2626" }}>⚠️ ОСТАНОВИ DROP DATABASE!</div>
            <div style={{ fontSize: 15, fontWeight: 800 }}>Выстави ровно <strong>13</strong> (выше 20 — сброс в 0!)</div>
          </div>

          <div
            style={{
              background: "#1E2430",
              color: r3Val === 13 ? "#4ADE80" : "#FDE047",
              borderRadius: 16,
              padding: "16px 0",
              textAlign: "center",
              fontSize: 54,
              fontWeight: 900,
              border: "3px solid #1E2430"
            }}
          >
            {r3Val}
          </div>

          {r3Flash && <div style={{ textAlign: "center", color: "#DC2626", fontWeight: 900, fontSize: 15 }}>{r3Flash}</div>}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <button
              className="comic-btn anim-jitter"
              onClick={() => applyOp("+5")}
              style={{ background: "#86EFAC", padding: "18px 8px", fontSize: 28 }}
            >
              +5
            </button>
            <button
              className="comic-btn"
              onClick={() => applyOp("-2")}
              style={{ background: "#FCA5A5", padding: "18px 8px", fontSize: 28, transform: "rotate(180deg)" }}
            >
              -2
            </button>
            <button
              className="comic-btn"
              onClick={() => applyOp("x2")}
              style={{ background: "#FDE047", padding: "18px 8px", fontSize: 28 }}
            >
              ×2
            </button>
          </div>

          <button
            className="comic-btn"
            onClick={() => {
              sfxFail();
              socket.emit("round:resolve", { result: "betrayal" });
            }}
            style={{ background: "#EA580C", color: "#fff", padding: "13px", fontSize: 15 }}
          >
            😈 Задеплоить в пятницу (слить {p1Name})
          </button>
        </div>
      );
    }

    // ROUND 4: 50-Screen ИБ Documentation Scroll Race!
    const handleScroll = () => {
      const el = scrollRef.current;
      if (!el) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      const pct = maxScroll > 0 ? Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)) : 100;
      setR4Pct(pct);
      socket.emit("round:progress", { r4ScrollPct: pct });
    };

    const hitTrap = () => {
      sfxFail();
      setR4TrapMsg("🚨 Задел сноску «Приложение №88»! Откинуло вверх!");
      if (scrollRef.current) {
        scrollRef.current.scrollTop = Math.max(0, scrollRef.current.scrollTop - 420);
      }
    };

    return (
      <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 15 }}>📜 Регламент ИБ (Том 47)</strong>
          <span style={{ fontWeight: 900, color: "#16A34A", fontSize: 16 }}>{r4Pct}%</span>
        </div>

        {r4TrapMsg && <div style={{ color: "#DC2626", fontWeight: 900, fontSize: 13 }}>{r4TrapMsg}</div>}

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          style={{
            height: 270,
            overflowY: "auto",
            background: "#FFFFFF",
            border: "3px solid #1E2430",
            borderRadius: 14,
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 14
          }}
        >
          {IB_PARAGRAPHS.map((text, idx) => (
            <div key={idx} style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.4, borderBottom: "1px dashed #CBD5E1", paddingBottom: 10 }}>
              {text}
              {(idx === 4 || idx === 10 || idx === 15) && (
                <div style={{ marginTop: 8 }}>
                  <button
                    onClick={hitTrap}
                    style={{
                      background: "#FEE2E2",
                      color: "#DC2626",
                      border: "2px solid #DC2626",
                      borderRadius: 8,
                      padding: "4px 10px",
                      fontSize: 12,
                      fontWeight: 900,
                      cursor: "pointer"
                    }}
                  >
                    📎 См. Приложение №88 (не нажимай!)
                  </button>
                </div>
              )}
            </div>
          ))}

          <button
            className="comic-btn"
            onClick={() => {
              sfxSuccess();
              socket.emit("round:resolve", { result: "success" });
            }}
            style={{ background: "#22C55E", color: "#fff", padding: "16px", fontSize: 17, marginTop: 6 }}
          >
            🏆 ПРОЧИТАЛ И ЗАБИРАЮ АКТЫ!
          </button>
        </div>

        <button
          className="comic-btn"
          onClick={() => {
            sfxFail();
            socket.emit("round:resolve", { result: "betrayal" });
          }}
          style={{ background: "#EA580C", color: "#fff", padding: "12px", fontSize: 14 }}
        >
          😈 Подписать не читая за {p1Name} (слить в ИБ)
        </button>
      </div>
    );
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: isDecider
          ? "linear-gradient(180deg, #FDE047 0%, #FB923C 100%)"
          : "linear-gradient(180deg, #38BDF8 0%, #818CF8 100%)",
        padding: "14px 14px 28px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14
      }}
    >
      {headerBar}

      {state.phase === "lobby" && (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 24, textAlign: "center" }}>
          <div style={{ fontSize: 42 }}>🎮</div>
          <h2 style={{ margin: "8px 0" }}>Ты в команде, {me.shortName}!</h2>
          <p style={{ fontSize: 16, fontWeight: 700, color: "#475569" }}>
            Смотри на большой экран — ждём остальных коллег и старт ведущего!
          </p>
        </div>
      )}

      {(state.phase === "intro" || state.phase === "map" || state.phase === "outcome") && (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 24, textAlign: "center" }}>
          <div style={{ fontSize: 44 }}>📺</div>
          <h2 style={{ margin: "8px 0" }}>Смотри на большой экран!</h2>
          <p style={{ fontSize: 15, fontWeight: 700, color: "#475569" }}>
            {state.phase === "intro" && "Мистер Муляж уже крадёт акты ФГИС ТП!"}
            {state.phase === "map" && `Готовимся к Раунду ${state.currentRound}...`}
            {state.phase === "outcome" && state.lastOutcome?.headline}
          </p>
        </div>
      )}

      {state.phase === "round" && isDecider && renderDeciderGame()}

      {state.phase === "round" && !isDecider && (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 900 }}>
              {me.playerId === p1?.playerId || me.playerId === p2?.playerId
                ? "🚨 ТЫ В ЛОВУШКЕ МУЛЯЖА!"
                : me.alive
                  ? "👀 Сейчас решает коллега!"
                  : "👻 Ты на удалёнке — кричи советы!"}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#475569", marginTop: 4 }}>
              Кидай реакции прямо на экран ресторана:
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {SHOUT_PRESETS.map((txt) => (
              <button
                key={txt}
                className="comic-btn"
                disabled={shoutCooldown}
                onClick={() => handleShout(txt)}
                style={{ background: "#FEF9C3", padding: "14px 8px", fontSize: 13 }}
              >
                {txt}
              </button>
            ))}
          </div>
        </div>
      )}

      {state.phase === "finale" && (
        <div className="comic-card anim-pop" style={{ width: "100%", maxWidth: 480, padding: 26, textAlign: "center" }}>
          <div style={{ fontSize: 56 }}>{me.alive ? "🏆" : "👻"}</div>
          <h2 style={{ margin: "8px 0", fontSize: 26 }}>
            {me.alive ? "ТЫ ВЫЖИЛ И СПАС АКТЫ!" : "ТЫ УШЁЛ НА УДАЛЁНКУ!"}
          </h2>
          <p style={{ fontSize: 16, fontWeight: 700, color: "#475569" }}>
            {me.alive ? "Забирай свой приз на большом экране!" : me.eliminatedReason || "Зато акты ФГИС ТП спасены!"}
          </p>
        </div>
      )}
    </div>
  );
}
