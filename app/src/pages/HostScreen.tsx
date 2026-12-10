import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState } from "../../shared/types";
import { socket, useGameState } from "../lib/socket";
import { useReducedMotion } from "../lib/hooks";
import { setSfxMuted, sfxChime, sfxFail, sfxPop, sfxSuck, sfxSuccess, sfxTick, sfxWhoosh } from "../lib/sfx";
import Stage from "../components/Stage";
import HostPanel, { HostPanelTrigger } from "../components/HostPanel";
import { AlertIcon } from "../components/icons";
import { Btn, INK, Panel } from "../components/ui";
import { Iris, ShoutLayer } from "../components/Fx";
import LobbyScene from "./host/LobbyScene";
import IntroScene from "./host/IntroScene";
import RouteScene from "./host/RouteScene";
import RoundScene from "./host/RoundScene";
import OutcomeScene from "./host/OutcomeScene";
import ResultsScene from "./host/ResultsScene";
import FinaleScene from "./host/FinaleScene";
import AwardsScene from "./host/AwardsScene";

const IRIS_CLOSE_MS = 360;
const IRIS_OPEN_MS = 460;

/** What the TV has to show first: the lobby art, then everything the first round needs. */
const PRELOAD_FIRST = [
  "/assets/bg/valley.webp",
  "/assets/art/title-logo.webp",
  "/assets/art/bush-left.webp",
  "/assets/art/bush-right.webp",
  "/assets/art/skippy.webp",
  "/assets/sprites/mulyazh_peek_folder.webp",
  "/assets/sprites/mulyazh_peek.webp",
  "/assets/sprites/mulyazh_peek_left.webp",
  "/assets/sprites/mulyazh_jump.webp",
  "/assets/sprites/nikita_holds.webp",
  "/assets/art/scene-acts-snatch.webp",
  "/assets/sprites/nikita_idle.webp",
  "/assets/sprites/nikita_panic.webp",
  "/assets/anim/mulyazh_smug.webp"
];
const PRELOAD_LATER = [
  "/assets/bg/r1.webp",
  "/assets/bg/r2.webp",
  "/assets/bg/r3.webp",
  "/assets/bg/r4.webp",
  "/assets/art/trap-calendar.webp",
  "/assets/art/trap-cage.webp",
  "/assets/art/trap-server.webp",
  "/assets/art/trap-archive.webp",
  "/assets/art/acts-folder.webp",
  "/assets/sprites/nikita_finale.webp",
  "/assets/art/fly-calendar-a.webp",
  "/assets/art/fly-bell-a.webp",
  "/assets/art/fly-calendar-b.webp",
  "/assets/art/fly-bell-b.webp",
  "/assets/anim/mulyazh_press.webp",
  "/assets/anim/mulyazh_docs.webp",
  "/assets/anim/mulyazh_caught.webp"
];

const warm = (urls: string[], seen: Set<string>) => {
  for (const u of urls) {
    if (seen.has(u)) continue;
    seen.add(u);
    const img = new Image();
    img.decoding = "async";
    img.src = u;
  }
};

/** The route board is one scene for its three beats: the route, «Что сделал Муляж», the rules. */
const sceneKey = (s: GameState) => `${s.phase === "rules" || s.phase === "brief" ? "route" : s.phase}:${s.currentRound ?? ""}`;

export default function HostScreen() {
  const { state } = useGameState();
  const reduced = useReducedMotion();
  const [qr, setQr] = useState<{ url: string; dataUrl: string } | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  // ---- Iris wipe between phases: the old scene stays on screen until the circle has closed ----
  const [view, setView] = useState<{ key: string; phase: GameState["phase"] } | null>(null);
  const [frozen, setFrozen] = useState<GameState | null>(null);
  const [iris, setIris] = useState<"closing" | "opening" | null>(null);
  const lastState = useRef<GameState | null>(null);
  const viewKey = useRef<string | null>(null);
  const wiping = useRef(false);

  useEffect(() => {
    const previous = lastState.current;
    lastState.current = state;
    if (!state) return;
    const nextKey = sceneKey(state);
    if (viewKey.current === nextKey) return; // same scene: live data (timer, shouts, progress) flows through
    if (viewKey.current === null || reduced) {
      viewKey.current = nextKey;
      setView({ key: nextKey, phase: state.phase });
      return;
    }
    if (wiping.current) return; // a wipe is running; it lands on the latest state by itself

    wiping.current = true;
    setFrozen(previous);
    setIris("closing");
    window.setTimeout(() => {
      const target = lastState.current ?? state;
      viewKey.current = sceneKey(target);
      setView({ key: sceneKey(target), phase: target.phase });
      setFrozen(null);
      setIris("opening");
      window.setTimeout(() => {
        setIris(null);
        wiping.current = false;
      }, IRIS_OPEN_MS);
    }, IRIS_CLOSE_MS);
  }, [state, reduced]);

  // ---- QR code: the server decides the address (the host's tunnel link, or wherever this page was opened) ----
  const joinUrl = state?.joinUrl ?? null;
  useEffect(() => {
    let alive = true;
    fetch("/api/qr")
      .then((r) => r.json())
      .then((d) => {
        if (alive && d.dataUrl) setQr({ url: String(d.url ?? ""), dataUrl: d.dataUrl });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [joinUrl]);

  // ---- Warm the cache: the lobby art at once, each colleague's loops as they take a seat ----
  const seen = useRef<Set<string>>(new Set());
  const phase = state?.phase;
  const characters = state ? state.players.map((p) => p.characterId).join(",") : "";
  useEffect(() => {
    if (!state) return;
    if (phase === "lobby" || phase === "intro" || phase === "route") warm(PRELOAD_FIRST, seen.current);
    // The round art is heavier: start it once the room is filling.
    if (state.players.length > 0 || phase !== "lobby") warm(PRELOAD_LATER, seen.current);
    for (const p of state.players) {
      warm(["panic", "victory", "idle"].map((pose) => `/assets/anim/${p.characterId}_${pose}.webp`), seen.current);
      warm([p.portraitUrl, `/assets/sprites/${p.characterId}_victory.webp`, `/assets/sprites/${p.characterId}_panic.webp`], seen.current);
    }
  }, [phase, characters, state]);

  // ---- Sound cues (none until the first click: browsers require a gesture; the host can mute them) ----
  const muted = state?.hostMuted ?? false;
  useEffect(() => setSfxMuted(muted), [muted]);
  const music = useRef<HTMLAudioElement>(null);
  const [musicBlocked, setMusicBlocked] = useState(false);
  const lobbyMusic = !phase || phase === "lobby" || phase === "intro" || phase === "route" || phase === "brief";
  const musicEnabled = Boolean(phase) && (lobbyMusic || phase === "round") && !muted;
  const musicSource = lobbyMusic ? "/assets/audio/lobby.mp3" : "/assets/audio/competition.mp3";
  const startMusic = useCallback(() => {
    const audio = music.current;
    if (!audio?.paused) return;
    audio.volume = 0.22;
    void audio.play().catch((error: DOMException) => {
      if (error.name === "NotAllowedError") setMusicBlocked(true);
    });
  }, []);
  useEffect(() => {
    const audio = music.current;
    if (!audio || !musicEnabled) return;

    // Click also works on touch screens, where pointerdown might not grant audio playback.
    window.addEventListener("click", startMusic);
    window.addEventListener("keydown", startMusic);
    startMusic();
    return () => {
      window.removeEventListener("click", startMusic);
      window.removeEventListener("keydown", startMusic);
      audio.pause();
    };
  }, [musicEnabled, musicSource, startMusic]);
  const prev = useRef<{ phase: string; step: number; players: number; timer: number; statuses: string } | null>(null);
  useEffect(() => {
    if (!state) return;
    const p = prev.current;
    const now = {
      phase: state.phase,
      step: state.introStep,
      players: state.players.length,
      timer: state.timerLeft,
      statuses: Object.values(state.playerStatuses).join()
    };
    prev.current = now;
    if (muted || !p) return;
    if (p.phase !== now.phase) {
      if (now.phase === "outcome") {
        if (state.lastOutcome?.type === "success") sfxSuccess();
        else {
          sfxSuck();
          sfxFail();
        }
      } else if (now.phase === "finale") {
        sfxSuccess();
        sfxChime();
      } else if (now.phase === "route") sfxWhoosh();
      else if (now.phase === "brief") sfxPop();
      else if (now.phase === "round") sfxPop();
      else if (now.phase === "lobby") sfxChime();
    }
    if (p.step !== now.step) sfxPop();
    if (now.phase === "lobby" && now.players > p.players) sfxChime();
    // Someone just closed a task, and the whole team is through
    if (now.phase === "round" && now.statuses !== p.statuses) sfxPop();
    if (now.phase === "round" && now.timer !== p.timer && now.timer <= 5 && now.timer > 0 && !state.paused) sfxTick();
  }, [state, muted]);

  // ---- Host hotkeys ----
  const next = useCallback(() => socket.emit("host:nextStep"), []);
  const togglePanel = useCallback(() => setPanelOpen((o) => !o), []);
  const closePanel = useCallback(() => setPanelOpen(false), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const s = lastState.current;
      if (!s) return;
      const key = e.key.toLowerCase();
      // «Дальше» on the remote: the next beat (route → briefing → rules → round)
      if (e.code === "Space" && (s.phase === "intro" || s.phase === "route" || s.phase === "brief" || s.phase === "rules" || s.phase === "outcome" || s.phase === "results" || s.phase === "finale")) {
        e.preventDefault();
        next();
      } else if ((key === "p" || key === "з") && s.phase === "round") {
        socket.emit("host:togglePause");
      } else if ((key === "s" || key === "ы") && s.phase === "round") {
        socket.emit("host:skipTimer");
      } else if (key === "m" || key === "ь") {
        socket.emit("host:setMuted", !s.hostMuted);
      } else if ((key === "r" || key === "к") && (s.phase === "finale" || s.phase === "awards")) {
        socket.emit("host:restart", { keepPlayers: true });
      } else if (key === "h" || key === "р") {
        togglePanel();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, togglePanel]);

  const shown = frozen ?? state;
  const shownPhase = view?.phase ?? null;
  const lost = state ? state.players.filter((p) => !p.isBot && !p.connected) : [];

  return (
    <>
      <audio ref={music} src={musicSource} preload="auto" loop onPlaying={() => setMusicBlocked(false)} />
      <Stage backdrop={shownPhase === "lobby" ? "/assets/bg/valley-tv.webp" : undefined}>
        {!state && (
          <Panel x={416} y={328} w={448} h={64} r={20} className="anim-pop">
            <div role="status" style={{ height: "100%", display: "grid", placeItems: "center", color: INK.tv, fontSize: 22, fontWeight: 800, textAlign: "center" }}>
              Подключаемся к серверу игры…
            </div>
          </Panel>
        )}
        {musicEnabled && musicBlocked && (
          <Btn x={52} y={680} w={152} h={32} r={10} size={14} onClick={startMusic} style={{ zIndex: 95 }}>
            Включить музыку
          </Btn>
        )}
        {shown && shownPhase && (
          <div key={view?.key ?? "boot"} style={{ position: "absolute", inset: 0 }}>
            {shownPhase === "lobby" && state && (
              <LobbyScene state={shown} qrDataUrl={qr?.dataUrl ?? ""} joinUrl={qr?.url ?? state.joinUrl} onStart={() => socket.emit("host:startGame")} />
            )}
            {shownPhase === "intro" && <IntroScene state={shown} onNext={next} />}
            {(shownPhase === "route" || shownPhase === "brief" || shownPhase === "rules") && <RouteScene state={shown} onNext={next} />}
            {shownPhase === "round" && <RoundScene state={shown} />}
            {shownPhase === "outcome" && <OutcomeScene state={shown} onNext={next} />}
            {shownPhase === "results" && <ResultsScene state={shown} onNext={next} />}
            {shownPhase === "finale" && <FinaleScene state={shown} onNext={next} />}
            {shownPhase === "awards" && <AwardsScene state={shown} onRestart={() => socket.emit("host:restart", { keepPlayers: true })} />}
          </div>
        )}
        {/* a colleague's phone dropped off the Wi-Fi: tell the hall while the timer runs.
            Right under the timer chip (its lower edge is at 121), as wide as the name: two
            patronymics must not be cut to «…». */}
        {state && lost.length > 0 && state.phase === "round" && (() => {
          const lostText = lost.length === 1 ? `${lost[0].shortName} не на связи` : `${lost.length} ${lost.length < 5 ? "игрока" : "игроков"} не на связи`;
          const lostW = Math.min(390, Math.round(lostText.length * 0.62 * 17) + 56);
          return (
            <Panel x={1238 - lostW} y={128} w={lostW} h={44} r={14} bg="#FDE6DC" border="#80505B" className="anim-pop" style={{ zIndex: 65 }}>
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 8, padding: "0 12px", whiteSpace: "nowrap" }}>
                <AlertIcon size={22} />
                <div className="anim-blink" style={{ minWidth: 0, fontSize: 17, fontWeight: 800, color: "#933E43", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {lostText}
                </div>
              </div>
            </Panel>
          );
        })()}
        {state && <ShoutLayer reactions={state.reactions} />}
        {state && <HostPanelTrigger onOpen={() => setPanelOpen(true)} />}
        {!reduced && <Iris mode={iris} />}
        {state && (
          <HostPanel
            state={state}
            muted={state.hostMuted}
            onToggleMute={() => socket.emit("host:setMuted", !state.hostMuted)}
            open={panelOpen}
            onClose={closePanel}
          />
        )}
      </Stage>
    </>
  );
}
