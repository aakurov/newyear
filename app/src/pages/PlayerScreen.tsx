import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CharacterId, GameState, PlayerState, RoundId } from "../../shared/types";
import { CHARACTERS, ROUNDS, joinNames } from "../../shared/roster";
import { reviveSocket, socket, useGameState } from "../lib/socket";
import { sfxPop, unlockAudio } from "../lib/sfx";
import { ConnectionScreen, HEADS, Illus, PauseOverlay, PhoneHead, RolePill, RoundHead } from "./play/PhoneUi";
import { BootScreen, CharacterPicker, DoneScreen, EliminatedScreen, FailScreen, FollowTvScreen, NominationScreen, ReadyScreen, SpectatorScreen } from "./play/Screens";
import Round1Jira from "./play/Round1Jira";
import Round2Captcha from "./play/Round2Captcha";
import Round3Patch from "./play/Round3Patch";
import Round4Intercept from "./play/Round4Intercept";

const ID_KEY = "fgis_tp_player_id";
const CHAR_KEY = "fgis_tp_character_id";

function getOrCreatePlayerId(): string {
  let id = localStorage.getItem(ID_KEY);
  if (!id) {
    id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem(ID_KEY, id);
  }
  return id;
}

type JoinReply = { ok: boolean; error?: string; spectator?: boolean };

/** What the colleagues outside the trap have to do, round by round. */
const RESCUE: Record<RoundId, string> = { 1: "закрой ФГИС-42", 2: "пройди капчу", 3: "подключи серверы", 4: "перехвати замечания" };

/**
 * The task is closed once per round. If the phone had no signal at that moment, the result is
 * sent again when the socket is back — nobody loses a solved task to the restaurant Wi-Fi.
 */
function useWin(state: GameState | null, playerId: string, connected: boolean) {
  const sent = useRef<{ seed: number; at: number } | null>(null);
  const seed = state?.puzzleSeed ?? 0;
  const phase = state?.phase;
  const playing = state?.playerStatuses?.[playerId] === "playing";
  const paused = Boolean(state?.paused);

  useEffect(() => {
    if (sent.current && sent.current.seed !== seed) sent.current = null;
  }, [seed]);

  const win = useCallback(() => {
    if (sent.current) return;
    sent.current = { seed, at: Date.now() };
    socket.emit("round:resolve", { result: "success" });
  }, [seed]);

  useEffect(() => {
    if (!connected || !sent.current || phase !== "round" || !playing) return;
    // Still «playing» on the server after a reconnect or a pause: the result is sent again.
    if (Date.now() - sent.current.at < 700) return;
    sent.current.at = Date.now();
    socket.emit("round:resolve", { result: "success" });
  }, [connected, phase, playing, paused]);

  return win;
}

/** The round on a phone: header with the countdown, the player's role, and the mini-game. */
function RoundScreen({ state, me, playerId, win }: { state: GameState; me: PlayerState; playerId: string; win: () => void }) {
  const round = (state.currentRound ?? 1) as RoundId;
  const trapped = state.trappedIds.includes(playerId);
  const colleagues = joinNames(
    state.trappedIds.map((id) => state.players.find((p) => p.playerId === id)),
    true
  );
  const pill = trapped ? "Ты в ловушке · сыграй, чтобы выбраться" : `Спаси ${colleagues} · ${RESCUE[round]}`;

  return (
    <>
      <RoundHead round={round} left={state.timerLeft} paused={state.paused} />
      <div className="p-body p-body-round" style={{ paddingTop: 0, paddingBottom: 6 }}>
        <RolePill trapped={trapped} text={pill} />
        {round === 1 && (
          <>
            <h1 className="p-title rt">Закрой задачу</h1>
            <p className="p-sub" style={{ marginTop: 1.4, padding: "0 21px", fontSize: 17, lineHeight: "20px", color: "#38596E" }}>
              Убери созвоны и нажми «Готово».
            </p>
            <Round1Jira state={state} onWin={win} />
          </>
        )}
        {round === 2 && <Round2Captcha state={state} onWin={win} />}
        {round === 3 && <Round3Patch state={state} onWin={win} />}
        {round === 4 && <Round4Intercept state={state} paused={state.paused} onWin={win} />}
      </div>
    </>
  );
}

/** «Акты вернулись!» is on the TV; the phone waits for the nominations. */
function FinaleWait({ me }: { me: PlayerState }) {
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right="Финал" rightStyle={{ color: "#235E46" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise">Акты вернулись!</h1>
        <p className="p-sub">Смотри на ТВ: ведущий называет номинантов.</p>
        <Illus bg="r4" characterId={me.characterId} pose={me.alive ? "victory" : "idle"} check={me.alive} />
      </div>
    </>
  );
}

export default function PlayerScreen() {
  const { state, connected } = useGameState();
  const playerId = useMemo(getOrCreatePlayerId, []);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [selected, setSelected] = useState<CharacterId | null>(() => {
    const saved = localStorage.getItem(CHAR_KEY) as CharacterId | null;
    return saved && CHARACTERS.some((c) => c.id === saved) ? saved : null;
  });

  const me = state?.players.find((p) => p.playerId === playerId) ?? null;
  const phase = state?.phase ?? null;
  const isLobby = phase === "lobby";

  const join = useCallback(
    (characterId: CharacterId) => {
      unlockAudio();
      sfxPop();
      setJoinError(null);
      setJoining(true);
      socket.timeout(6000).emit("player:join", { playerId, characterId }, (err: Error | null, resp?: JoinReply) => {
        setJoining(false);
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
  // auto-join; being seated again (the server re-bound the socket) consumes it.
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
  const joiningNow = joining;
  useEffect(() => {
    if (!connected || !isLobby || me || joiningNow || !autoJoinAllowed.current) return;
    const saved = localStorage.getItem(CHAR_KEY) as CharacterId | null;
    if (!saved || !CHARACTERS.some((c) => c.id === saved)) return;
    autoJoinAllowed.current = false;
    join(saved);
  }, [connected, isLobby, me, joiningNow, join]);

  const win = useWin(state, playerId, connected);
  const roundStatus = me ? state?.playerStatuses?.[playerId] ?? null : null;

  let screen: ReactNode;
  if (!state) screen = <BootScreen />;
  else if (!me) screen = isLobby ? <CharacterPicker state={state} selected={selected} joining={joining} error={joinError} onSelect={setSelected} onJoin={() => selected && join(selected)} /> : <SpectatorScreen state={state} />;
  else if (phase === "lobby") screen = <ReadyScreen me={me} count={state.players.length} />;
  else if (phase === "intro" || phase === "route") screen = <FollowTvScreen state={state} />;
  else if (phase === "round") {
    if (!me.alive) screen = <EliminatedScreen state={state} me={me} />;
    else if (roundStatus === "playing") screen = <RoundScreen key={state.puzzleSeed} state={state} me={me} playerId={playerId} win={win} />;
    else screen = <DoneScreen state={state} me={me} waiting />;
  } else if (phase === "outcome" || phase === "results") {
    const row = state.lastOutcome?.rows.find((r) => r.playerId === playerId);
    screen = !me.alive ? <EliminatedScreen state={state} me={me} /> : row && row.timeSec !== null ? <DoneScreen state={state} me={me} waiting={false} /> : <FailScreen state={state} me={me} />;
  } else if (phase === "finale") screen = me.alive ? <FinaleWait me={me} /> : <EliminatedScreen state={state} me={me} />;
  else screen = <NominationScreen state={state} me={me} />;

  const inRound = phase === "round" && Boolean(me?.alive) && roundStatus === "playing";

  return (
    <>
      <div className={`phone${inRound ? " phone-round" : ""}${state?.paused && inRound ? " is-paused" : ""}`}>
        <div key={state ? `${state.phase}:${state.currentRound ?? ""}:${state.puzzleSeed}` : "boot"} className="anim-scene" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {screen}
        </div>
      </div>
      {state?.paused && inRound && <PauseOverlay />}
      {!connected && <ConnectionScreen />}
    </>
  );
}
