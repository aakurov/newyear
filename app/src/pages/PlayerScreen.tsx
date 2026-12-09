import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasBg } from "../../shared/artManifest";
import { CHARACTERS, ROUNDS, accName, did } from "../../shared/roster";
import type { CharacterId, GameState, RoundResult } from "../../shared/types";
import { Portrait } from "../components/Portrait";
import { reviveSocket, socket, useGameState } from "../lib/socket";
import { sfxPop, unlockAudio } from "../lib/sfx";
import CharacterPicker, { ShoutGrid } from "./play/CharacterPicker";
import Round1Invites from "./play/Round1Invites";
import Round2Captcha from "./play/Round2Captcha";
import Round3Calculator from "./play/Round3Calculator";
import Round4Docs from "./play/Round4Docs";

const ID_KEY = "fgis_tp_player_id";
const CHAR_KEY = "fgis_tp_character_id";
const WALLPAPER = hasBg("phone.jpg") ? "/assets/bg/phone.jpg" : null;

function getOrCreatePlayerId(): string {
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(ID_KEY, id);
  }
  return id;
}

type JoinReply = { ok: boolean; error?: string; spectator?: boolean };

const cardStyle = { width: "100%", padding: 18, textAlign: "center" as const } as const;

export default function PlayerScreen() {
  const { state, connected } = useGameState();
  const playerId = useMemo(getOrCreatePlayerId, []);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joiningId, setJoiningId] = useState<CharacterId | null>(null);

  const me = state?.players.find((p) => p.playerId === playerId) ?? null;
  const phase = state?.phase ?? null;
  const isLobby = phase === "lobby";

  const join = useCallback(
    (characterId: CharacterId) => {
      unlockAudio();
      sfxPop();
      setJoinError(null);
      setJoiningId(characterId);
      socket.timeout(6000).emit("player:join", { playerId, characterId }, (err: Error | null, resp?: JoinReply) => {
        setJoiningId(null);
        if (err || !resp?.ok) {
          setJoinError(err ? "Сервер не отвечает. Проверь мобильный интернет и попробуй ещё раз." : resp?.error || "Не удалось выбрать персонажа");
          return;
        }
        localStorage.setItem(CHAR_KEY, characterId);
      });
    },
    [playerId]
  );

  // Bind this socket to the player on every (re)connect — that is the whole reconnect story.
  useEffect(() => {
    if (connected) socket.emit("player:reconnect", { playerId });
  }, [connected, playerId]);

  // A locked iPhone freezes the tab and its socket. On resume: probe the transport, rebuild it if it died, re-sync.
  useEffect(() => {
    let timer: number | undefined;
    const resume = () => {
      if (document.visibilityState !== "visible") return;
      reviveSocket(() => undefined);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => socket.emit("player:reconnect", { playerId }), 700);
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", resume);
    };
  }, [playerId]);

  // Sit back down automatically after a page reload or a dropped connection — but not after the
  // host's deliberate "full reset" (that one happens without a disconnect). A drop re-arms the
  // auto-join; being seated again (the server re-bound the socket) consumes it — otherwise a phone
  // that had reconnected once would walk straight back in after the host's full reset.
  const autoJoinAllowed = useRef(true);
  useEffect(() => {
    const onDrop = () => {
      autoJoinAllowed.current = true;
    };
    socket.on("disconnect", onDrop);
    return () => {
      socket.off("disconnect", onDrop);
    };
  }, []);
  useEffect(() => {
    if (me) autoJoinAllowed.current = false;
  }, [me]);

  const joining = joiningId !== null;
  useEffect(() => {
    if (!connected || !isLobby || me || joining || !autoJoinAllowed.current) return;
    const saved = localStorage.getItem(CHAR_KEY) as CharacterId | null;
    if (!saved || !CHARACTERS.some((c) => c.id === saved)) return;
    autoJoinAllowed.current = false;
    join(saved);
  }, [connected, isLobby, me, joining, join]);

  const isActivePlayer = Boolean(me && phase === "round" && (state?.activePlayerIds ?? []).includes(playerId));
  const myRoundStatus = state?.playerStatuses?.[playerId] ?? "playing";
  const fillsScreen = Boolean(isActivePlayer && myRoundStatus === "playing" && state?.currentRound === 4);

  if (!state) {
    return (
      <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", color: "#FFFBF2", padding: 24, textAlign: "center" }}>
        <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.3 }}>Подключаемся к игре…</div>
        <div style={{ fontSize: 14, fontWeight: 800, opacity: 0.8, marginTop: 8 }}>Проверь мобильный интернет</div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100dvh",
        ...(fillsScreen ? { height: "100dvh", overflow: "hidden" } : {}),
        padding: "10px 12px calc(14px + env(safe-area-inset-bottom))",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
        backgroundImage: [
          WALLPAPER ? `linear-gradient(180deg, rgba(255,251,242,0.55), rgba(255,251,242,0.35)), url(${WALLPAPER})` : "linear-gradient(180deg, #8CD3F8 0%, #C7ECFF 48%, #9EDC77 48%, #6DBE4B 100%)"
        ].join(", "),
        backgroundSize: "cover",
        backgroundPosition: "center top",
        backgroundRepeat: "no-repeat",
        overflowX: "hidden",
        fontFamily: "inherit",
        color: "#1E2430"
      }}
    >
      <div style={{ width: "100%", maxWidth: 480, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, ...(fillsScreen ? { flex: "1 1 auto", minHeight: 0 } : {}) }}>
        {!connected && (
          <div role="status" className="comic-card anim-pop" style={{ ...cardStyle, padding: "10px 14px", background: "#FDE047", fontSize: 15, fontWeight: 1000 }}>
            🟡 Связь пропала — восстанавливаем… Не закрывай вкладку!
          </div>
        )}

        {!me && isLobby && <CharacterPicker state={state} connected={connected} joiningId={joiningId} error={joinError} onPick={join} />}
        {!me && !isLobby && (
          <>
            <Header ghost title="Ты зритель 📣" sub={phase === "finale" ? "Игра завершена" : "Игра уже идёт — болей за команду!"} />
            <ShoutGrid onShout={shout} title="Кидай облачка на общий экран — подсказывай Решале!" />
          </>
        )}

        {me && (
          <>
            <Header
              portrait
              id={me.characterId}
              title={me.shortName}
              sub={me.alive ? "🟢 В игре" : "👻 На удалёнке"}
              timer={phase === "round" ? state.timerLeft : null}
              paused={state.paused}
            />

            {phase === "lobby" && (
              <div className="comic-card anim-pop" style={cardStyle}>
                <Portrait id={me.characterId} size={112} highlight />
                <div style={{ fontSize: 24, fontWeight: 1000, marginTop: 8, lineHeight: 1.15 }}>Ты в команде, {me.shortName}!</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#475569", marginTop: 4 }}>
                  {me.name !== me.shortName ? `${me.name} • ` : ""}
                  {CHARACTERS.find((c) => c.id === me.characterId)?.roleTitle}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#334155", marginTop: 10, lineHeight: 1.35 }}>
                  Смотри на большой экран — ждём остальных коллег и старт ведущего!
                </div>
                <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                  {state.players.map((p) => (
                    <Portrait key={p.playerId} id={p.characterId} size={44} />
                  ))}
                </div>
                <div style={{ fontSize: 14, fontWeight: 1000, marginTop: 8 }}>
                  Собралось {state.players.length} из 8
                </div>
              </div>
            )}

            {(phase === "intro" || phase === "map" || phase === "outcome") && (
              <Intermission state={state} playerId={playerId} />
            )}

            {phase === "round" && state.roundMeta && (
              isActivePlayer && myRoundStatus === "playing" ? (
                <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, ...(fillsScreen ? { flex: "1 1 auto", minHeight: 0 } : {}) }}>
                  <DeciderGame state={state} playerId={playerId} fillsScreen={fillsScreen} />
                  {state.paused && <PauseOverlay />}
                </div>
              ) : isActivePlayer && myRoundStatus === "done" ? (
                <DoneWaiting state={state} onShout={shout} />
              ) : (
                <RoundSpectator state={state} playerId={playerId} onShout={shout} />
              )
            )}

            {phase === "finale" && state.finale && <FinaleCard state={state} playerId={playerId} />}
          </>
        )}
      </div>
    </div>
  );
}

function shout(text: string) {
  sfxPop();
  socket.emit("player:shout", { text });
}

function Header({ id, title, sub, timer, paused, portrait = false, ghost = false }: { id?: CharacterId; title: string; sub: string; timer?: number | null; paused?: boolean; portrait?: boolean; ghost?: boolean }) {
  return (
    <div className="comic-card" style={{ width: "100%", padding: "8px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        {id && <Portrait id={id} size={48} grayscale={ghost} />}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 1000, fontSize: 18, lineHeight: 1.1, overflowWrap: "anywhere" }}>{title}</div>
          <div style={{ fontSize: 13, fontWeight: 900, color: sub.includes("удалёнке") ? "#DC2626" : "#15803D", lineHeight: 1.2 }}>{sub}</div>
        </div>
      </div>
      {timer !== undefined && timer !== null && (
        <div className={timer <= 5 && !paused ? "anim-urgent" : undefined} style={{ flex: "none", background: paused ? "#CBD5E1" : timer <= 5 ? "#FCA5A5" : "#FCD34D", border: "3px solid var(--ink)", borderRadius: 12, padding: "5px 12px", fontWeight: 1000, fontSize: 22, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {paused ? "ПАУЗА" : `0:${String(timer).padStart(2, "0")}`}
        </div>
      )}
    </div>
  );
}

function DeciderGame({ state, playerId, fillsScreen }: { state: GameState; playerId: string; fillsScreen: boolean }) {
  const resolve = useCallback((result: RoundResult) => socket.emit("round:resolve", { result }), []);
  const p1 = state.players.find((p) => p.playerId === state.target1Id);
  const p2 = state.players.find((p) => p.playerId === state.target2Id);
  // Names come in two cases: nominative for subjects, accusative for "спаси кого".
  const names = { p1Name: p1?.shortName ?? "коллега", p2Name: p2?.shortName ?? "коллега", p1Acc: accName(p1), p2Acc: accName(p2) };
  const meta = state.roundMeta!;
  const round = state.currentRound ?? 1;

  const singleTrap = !p2 || p2.playerId === p1?.playerId;
  const activeCount = state.activePlayerIds?.length ?? 1;
  const doneCount = (state.activePlayerIds ?? []).filter((id) => state.playerStatuses?.[id] === "done").length;

  return (
    <>
      <div className="comic-card anim-pop" style={{ width: "100%", padding: "10px 14px", background: "#FEF9C3", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ fontSize: 34, lineHeight: 1 }}>⚡</div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 1000, lineHeight: 1.15 }}>
            Раунд {round}/4: {meta.title} {activeCount > 1 ? `(${doneCount}/${activeCount})` : ""}
          </div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#475569", lineHeight: 1.25, marginTop: 2 }}>
            Спаси {singleTrap ? names.p1Acc : `${names.p1Acc} и ${names.p2Acc}`}! {activeCount > 1 ? "Победа, когда справятся все!" : "Пока таймер не сгорел!"}
          </div>
        </div>
      </div>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", ...(fillsScreen ? { flex: "1 1 auto", minHeight: 0 } : {}) }}>
        {round === 1 && <Round1Invites {...names} onResolve={resolve} />}
        {round === 2 && <Round2Captcha {...names} onResolve={resolve} />}
        {round === 3 && <Round3Calculator {...names} onResolve={resolve} timerLeft={state.timerLeft} timerTotal={state.timerTotal} />}
        {round === 4 && <Round4Docs {...names} onResolve={resolve} fillsScreen={fillsScreen} />}
      </div>
    </>
  );
}

function DoneWaiting({ state, onShout }: { state: GameState; onShout: (t: string) => void }) {
  const total = state.activePlayerIds?.length ?? 1;
  const done = (state.activePlayerIds ?? []).filter((id) => state.playerStatuses?.[id] === "done").length;
  return (
    <>
      <div className="comic-card anim-pop" style={{ ...cardStyle, background: "#DCFCE7" }}>
        <div style={{ fontSize: 42, lineHeight: 1 }}>✅</div>
        <div style={{ fontSize: 22, fontWeight: 1000, marginTop: 6, color: "#15803D" }}>Ты справился!</div>
        <div style={{ fontSize: 15, fontWeight: 900, color: "#334155", marginTop: 4 }}>
          Ждём остальных коллег: {done} из {total} готово
        </div>
      </div>
      <ShoutGrid onShout={onShout} title="Подгоняй остальных на общем экране!" />
    </>
  );
}

function PauseOverlay() {
  return (
    <div className="comic-card anim-pop" role="status" style={{ position: "fixed", left: "50%", top: "50%", transform: "translate(-50%, -50%)", zIndex: 60, padding: "20px 34px", textAlign: "center", background: "#FDE047", fontSize: 28, fontWeight: 1000 }}>
      ⏸ ПАУЗА
      <div style={{ fontSize: 15, fontWeight: 800, marginTop: 6 }}>Ведущий остановил игру. Экран заблокирован!</div>
    </div>
  );
}

function Intermission({ state, playerId }: { state: GameState; playerId: string }) {
  const me = state.players.find((p) => p.playerId === playerId);
  const o = state.lastOutcome;

  let icon = "📺";
  let title = "Смотри на большой экран!";
  let text = "Мистер Муляж уже крадёт акты ФГИС ТП!";
  if (state.phase === "map") {
    const meta = ROUNDS[state.currentRound ?? 1];
    icon = "🗺️";
    title = `Локация: ${meta.place}`;
    text = `Раунд ${meta.id} из 4: ${meta.title}. Решала — тот, чей телефон откроет бесячий интерфейс. Возможно, твой!`;
  } else if (state.phase === "outcome" && o) {
    icon = o.type === "success" ? "🎉" : o.type === "betrayal" ? "😈" : "💀";
    title = o.headline;
    text = o.description;
  }
  const iAmOut = Boolean(me && o?.eliminatedPlayerId === me.playerId && !me.alive);

  return (
    <div className="comic-card anim-pop" style={cardStyle}>
      <div style={{ fontSize: 56, lineHeight: 1 }}>{icon}</div>
      <div style={{ fontSize: 22, fontWeight: 1000, margin: "10px 0 6px", lineHeight: 1.2 }}>{title}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#475569", lineHeight: 1.35 }}>{text}</div>
      {iAmOut && me?.eliminatedReason && (
        <div className="anim-pop" style={{ marginTop: 12, background: "#FEE2E2", border: "3px solid #DC2626", borderRadius: 14, padding: "10px 12px", color: "#B91C1C", fontWeight: 1000, fontSize: 16, lineHeight: 1.25 }}>
          👻 Тебя отправили на удалёнку: {me.eliminatedReason}
          <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>Не скучай — дальше кидай советы с телефона!</div>
        </div>
      )}
    </div>
  );
}

function RoundSpectator({ state, playerId, onShout }: { state: GameState; playerId: string; onShout: (t: string) => void }) {
  const me = state.players.find((p) => p.playerId === playerId)!;
  const decider = state.players.find((p) => p.playerId === state.deciderId);
  const trappedMe = state.target1Id === playerId || state.target2Id === playerId;
  const iAmP1 = state.target1Id === playerId;
  const dName = decider?.shortName ?? "коллега";

  const head = trappedMe
    ? `🚨 ТЫ В ЛОВУШКЕ МУЛЯЖА!`
    : me.alive
      ? "👀 Сейчас решает коллега!"
      : "👻 Ты на удалёнке — командуй с дивана!";
  const line = trappedMe
    ? `За тебя решает ${dName}${iAmP1 ? `. ${decider?.female ? "Она может нажать красную кнопку и слить тебя — кричи, чтобы спасала!" : "Он может нажать красную кнопку и слить тебя — кричи, чтобы спасал!"}` : ". Кричи подсказки — от этого зависит твоя судьба!"}`
    : me.alive
      ? `${dName} решает судьбу коллег. Подсказывай — зал в ресторане тоже орёт!`
      : `${me.eliminatedReason ?? "Удалёнка"}. Зато твои советы видит весь ресторан.`;

  return (
    <>
    <div className="comic-card anim-pop" style={{ width: "100%", padding: 16, display: "flex", flexDirection: "column", gap: 10, textAlign: "center" }}>
      <div className={trappedMe ? "anim-shake" : undefined} style={{ fontSize: 20, fontWeight: 1000, lineHeight: 1.15, color: trappedMe ? "#DC2626" : "#1E2430" }}>
        {head}
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, color: "#475569", lineHeight: 1.35 }}>{line}</div>
      {state.paused && <div style={{ fontSize: 16, fontWeight: 1000 }}>⏸ Ведущий поставил паузу</div>}
    </div>
    <ShoutGrid onShout={onShout} title="Кидай реакции — они всплывут на экране ресторана:" />
    </>
  );
}

function FinaleCard({ state, playerId }: { state: GameState; playerId: string }) {
  const me = state.players.find((p) => p.playerId === playerId)!;
  const f = state.finale!;
  const award = f.awards.find((a) => a.winnerCharacterId === me.characterId);
  return (
    <div className="comic-card anim-pop" style={cardStyle}>
      <div className="anim-hop" style={{ fontSize: 76, lineHeight: 1 }}>
        {me.alive ? "🏆" : "👻"}
      </div>
      <div style={{ fontSize: 26, fontWeight: 1000, lineHeight: 1.15, margin: "10px 0 6px", color: me.alive ? "#15803D" : "#6D28D9" }}>
        {me.alive ? did(me, "ТЫ ВЫЖИЛ И СПАС АКТЫ!", "ТЫ ВЫЖИЛА И СПАСЛА АКТЫ!") : did(me, "ТЫ УШЁЛ НА УДАЛЁНКУ!", "ТЫ УШЛА НА УДАЛЁНКУ!")}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#475569", lineHeight: 1.35 }}>
        {me.alive ? "Забирай свой приз — тебя зовут на общем экране!" : (me.eliminatedReason || "Зато акты ФГИС ТП спасены!")}
      </div>
      {award && (
        <div className="anim-pop" style={{ marginTop: 14, background: "#FEF08A", border: "3px solid var(--ink)", borderRadius: 14, padding: "10px 12px", fontSize: 15, fontWeight: 1000, lineHeight: 1.25 }}>
          {award.emoji} Твоя номинация: «{award.title}»
          <div style={{ fontSize: 13, fontWeight: 800, color: "#475569", marginTop: 4 }}>{award.reason}</div>
        </div>
      )}
      <div style={{ fontSize: 13, fontWeight: 800, color: "#64748B", marginTop: 12 }}>Ведущий может запустить реванш — оставайся на связи!</div>
    </div>
  );
}
