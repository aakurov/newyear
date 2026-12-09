import { useCallback, useEffect, useRef, useState } from "react";
import type { GameState } from "../../shared/types";
import { hasAnim, hasBg } from "../../shared/artManifest";
import { socket, useGameState } from "../lib/socket";
import { useReducedMotion } from "../lib/hooks";
import { sfxChime, sfxFail, sfxPop, sfxSuck, sfxSuccess, sfxTick, sfxWhoosh } from "../lib/sfx";
import Stage from "../components/Stage";
import HostPanel from "../components/HostPanel";
import { Iris, ShoutLayer } from "../components/Fx";
import LobbyScene, { LOBBY_BG } from "./host/LobbyScene";
import IntroScene from "./host/IntroScene";
import MapScene from "./host/MapScene";
import RoundScene from "./host/RoundScene";
import OutcomeScene from "./host/OutcomeScene";
import FinaleScene from "./host/FinaleScene";

const IRIS_CLOSE_MS = 360;
const IRIS_OPEN_MS = 460;

interface View {
  key: string;
  phase: GameState["phase"];
}

const sceneKey = (s: GameState) => `${s.phase}:${s.currentRound ?? ""}`;

export default function HostScreen() {
  const { state } = useGameState();
  const reduced = useReducedMotion();
  const [qr, setQr] = useState<{ url: string; dataUrl: string } | null>(null);
  const [muted, setMuted] = useState(false);

  // ---- Iris wipe between phases: the old scene stays on screen until the circle has closed ----
  const [view, setView] = useState<View | null>(null);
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

    const swapTo = (target: GameState) => {
      viewKey.current = sceneKey(target);
      setView({ key: sceneKey(target), phase: target.phase });
    };

    if (viewKey.current === null || reduced) {
      swapTo(state);
      return;
    }
    if (wiping.current) return; // a wipe is running; it lands on the latest state by itself

    wiping.current = true;
    setFrozen(previous);
    setIris("closing");
    window.setTimeout(() => {
      swapTo(lastState.current ?? state);
      setFrozen(null);
      setIris("opening");
      window.setTimeout(() => {
        setIris(null);
        wiping.current = false;
      }, IRIS_OPEN_MS);
    }, IRIS_CLOSE_MS);
  }, [state, reduced]);

  // ---- QR code ----
  const joinUrl = state?.joinUrl ?? null;
  useEffect(() => {
    if (joinUrl === null) return;
    let alive = true;
    // The server decides the address: the host's tunnel link, or wherever this page was opened from.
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

  // ---- Warm the cache once per asset for what the show needs next ----
  const seen = useRef<Set<string>>(new Set());
  const phase = state?.phase;
  const currentRound = state?.currentRound;
  const playerIds = state ? state.players.map((p) => p.characterId).join(",") : "";
  useEffect(() => {
    const urls: string[] = [LOBBY_BG, "/assets/portraits/nikita.webp", "/assets/portraits/mulyazh.webp"].filter(
      (u): u is string => Boolean(u)
    );
    const anim = (id: string, pose: string) => {
      if (hasAnim(id, pose)) urls.push(`/assets/anim/${id}_${pose}.webp`);
    };
    anim("nikita", "idle");
    anim("nikita", "panic");
    anim("nikita", "solve");
    anim("nikita", "victory");
    anim("mulyazh", "steal");
    anim("mulyazh", "caught");
    anim("vortex", "spin");
    if (phase === "intro" || phase === "map" || phase === "round") {
      for (const n of [1, 2, 3, 4]) if (hasBg(`r${n}.jpg`)) urls.push(`/assets/bg/r${n}.jpg`);
      if (hasBg("map.jpg")) urls.push("/assets/bg/map.jpg");
    }
    if (phase === "round" || phase === "outcome") {
      for (const id of playerIds.split(",").filter(Boolean)) {
        anim(id, "panic");
        anim(id, "solve");
        anim(id, "victory");
      }
    }
    for (const u of urls) {
      if (seen.current.has(u)) continue;
      seen.current.add(u);
      const img = new Image();
      img.decoding = "async";
      img.src = u;
    }
  }, [phase, currentRound, playerIds]);

  // ---- Sound cues (no sound until the host's first click: browsers require a gesture) ----
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const prev = useRef<{ phase: string; step: number; players: number; timer: number } | null>(null);
  useEffect(() => {
    if (!state) return;
    const p = prev.current;
    const now = { phase: state.phase, step: state.introStep, players: state.players.length, timer: state.timerLeft };
    prev.current = now;
    if (mutedRef.current || !p) return;
    if (p.phase !== now.phase) {
      if (now.phase === "outcome") {
        const type = state.lastOutcome?.type;
        if (type === "success") sfxSuccess();
        else if (type === "betrayal") sfxFail();
        else {
          sfxSuck();
          sfxFail();
        }
      } else if (now.phase === "finale") {
        sfxSuccess();
        sfxChime();
      } else if (now.phase === "map") sfxWhoosh();
      else if (now.phase === "round") sfxPop();
      else if (now.phase === "lobby") sfxChime();
    }
    if (p.step !== now.step) sfxPop();
    if (now.phase === "lobby" && now.players > p.players) sfxChime();
    if (now.phase === "round" && now.timer !== p.timer && now.timer <= 5 && now.timer > 0 && !state.paused) sfxTick();
  }, [state]);

  // ---- Host hotkeys ----
  const next = useCallback(() => socket.emit("host:nextStep"), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const s = lastState.current;
      if (!s) return;
      const key = e.key.toLowerCase();
      if (e.code === "Space" && (s.phase === "intro" || s.phase === "map" || s.phase === "outcome")) {
        e.preventDefault();
        next();
      } else if ((key === "p" || key === "з") && s.phase === "round") {
        socket.emit("host:togglePause");
      } else if ((key === "s" || key === "ы") && s.phase === "round") {
        socket.emit("host:skipTimer");
      } else if (key === "m" || key === "ь") {
        setMuted((m) => !m);
      } else if ((key === "r" || key === "к") && s.phase === "finale") {
        socket.emit("host:restart", { keepPlayers: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const shown = frozen ?? state;
  const shownPhase = view?.phase ?? null;

  return (
    <>
      <Stage>
        {shown && shownPhase && (
          <div key={view?.key ?? "boot"} style={{ position: "absolute", inset: 0 }}>
            {shownPhase === "lobby" && state && (
              <LobbyScene state={shown} qrDataUrl={qr?.dataUrl ?? ""} joinUrl={qr?.url ?? state.joinUrl} onStart={() => socket.emit("host:startGame")} />
            )}
            {shownPhase === "intro" && <IntroScene state={shown} onNext={next} />}
            {shownPhase === "map" && <MapScene state={shown} />}
            {shownPhase === "round" && shown.roundMeta && <RoundScene state={shown} />}
            {shownPhase === "outcome" && shown.lastOutcome && <OutcomeScene state={shown} onNext={next} />}
            {shownPhase === "finale" && shown.finale && <FinaleScene state={shown} onRestart={() => socket.emit("host:restart", { keepPlayers: true })} />}
          </div>
        )}
        {state && <ShoutLayer reactions={state.reactions} />}
        {!reduced && <Iris mode={iris} />}
      </Stage>
      {state && <HostPanel state={state} muted={muted} onToggleMute={() => setMuted((m) => !m)} />}
      {!state && (
        <div style={{ position: "fixed", inset: 0, display: "grid", placeItems: "center", color: "#FFFBF2", fontSize: 28, fontWeight: 900, textAlign: "center", padding: 24 }}>
          Подключаемся к серверу игры…
        </div>
      )}
    </>
  );
}
