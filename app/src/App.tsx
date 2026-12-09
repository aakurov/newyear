import React from "react";
import HostScreen from "./pages/HostScreen";
import PlayerScreen from "./pages/PlayerScreen";
import { hasBg } from "../shared/artManifest";

export default function App() {
  const path = window.location.pathname;

  if (path.startsWith("/host")) {
    return <HostScreen />;
  }
  if (path.startsWith("/play")) {
    return <PlayerScreen />;
  }

  // Landing chooser so you can open either TV Host or Phone Controller in 1 tap
  return (
    <div
      style={{
        minHeight: "100dvh",
        backgroundImage: [
          "linear-gradient(180deg, rgba(20,25,35,0.45), rgba(20,25,35,0.65))",
          hasBg("lobby.jpg") ? `url('/assets/bg/lobby.jpg')` : "linear-gradient(180deg, #8CD3F8, #6DBE4B)"
        ].join(", "),
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "grid",
        placeItems: "center",
        padding: 24
      }}
    >
      <div className="comic-card anim-pop" style={{ maxWidth: 520, width: "100%", padding: 32, textAlign: "center", display: "flex", flexDirection: "column", gap: 18 }}>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 1000, lineHeight: 1.1 }}>
          ОХОТА ЗА АКТАМИ <span style={{ whiteSpace: "nowrap" }}>ФГИС ТП</span>
        </h1>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#475569" }}>Выбери режим устройства для запуска игры в ресторане:</p>

        <a href="/host" className="comic-btn" style={{ background: "#FCD34D", color: "#1E2430", padding: "18px 20px", fontSize: 20, textDecoration: "none" }}>
          📺 Общий экран (ТВ / Проектор)
        </a>
        <a href="/play" className="comic-btn" style={{ background: "#22C55E", color: "#fff", padding: "18px 20px", fontSize: 20, textDecoration: "none" }}>
          📱 Телефон игрока (Пульт)
        </a>
      </div>
    </div>
  );
}
