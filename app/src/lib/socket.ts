import { io, Socket } from "socket.io-client";
import { useEffect, useState } from "react";
import type { GameState } from "../../shared/types";

// WebSocket-first, polling only as a fallback (some restaurant Wi-Fi blocks upgrades).
export const socket: Socket = io({
  autoConnect: true,
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  reconnectionDelayMax: 4000,
  randomizationFactor: 0.5,
  timeout: 10000
});

/** Re-open the transport right now instead of waiting for a heartbeat timeout. */
export function nudgeSocket() {
  if (!socket.connected) socket.connect();
}

if (typeof window !== "undefined") {
  // iOS Safari freezes a locked phone's tab and drops its socket. The moment the page is
  // visible again (unlock, app switch, network back) we reconnect instead of waiting.
  const onVisible = () => {
    if (document.visibilityState === "visible") nudgeSocket();
  };
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pageshow", nudgeSocket);
  window.addEventListener("online", nudgeSocket);
  window.addEventListener("focus", nudgeSocket);
}

/**
 * Round-trip probe used after a resume: if a socket that *looks* connected cannot answer
 * within the timeout, the transport is a zombie and is rebuilt from scratch.
 */
export function reviveSocket(done: (alive: boolean) => void) {
  if (!socket.connected) {
    nudgeSocket();
    done(false);
    return;
  }
  socket.timeout(2500).emit("ping:app", (err: Error | null) => {
    if (err) {
      socket.disconnect().connect();
      done(false);
    } else {
      done(true);
    }
  });
}

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState<boolean>(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (next: GameState) => {
      // Handy for the host at the restaurant (console) and for end-to-end checks.
      (window as unknown as { __FGIS_STATE__?: GameState }).__FGIS_STATE__ = next;
      (window as unknown as { __FGIS_SOCKET__?: Socket }).__FGIS_SOCKET__ = socket;
      setState(next);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("state", onState);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("state", onState);
    };
  }, []);

  return { state, connected };
}
