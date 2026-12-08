import { io, Socket } from "socket.io-client";
import { useEffect, useState } from "react";
import type { GameState } from "../../shared/types";

export const socket: Socket = io({
  autoConnect: true,
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 600
});

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [connected, setConnected] = useState<boolean>(socket.connected);

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (next: GameState) => setState(next);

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
