import { hasBg } from "../shared/artManifest";
import HostScreen from "./pages/HostScreen";
import PlayerScreen from "./pages/PlayerScreen";
import ControlScreen from "./pages/ControlScreen";

function Landing() {
  const art = (name: string) => (hasBg(name) ? `/assets/bg/${name}` : null);
  const link = (href: string, label: string, hint: string, primary: boolean) => (
    <a href={href} className={`btn ${primary ? "" : "btn-white"}`} style={{ width: "100%", minHeight: 64, flexDirection: "column", gap: 2, borderRadius: 18, fontSize: 20, textDecoration: "none" }}>
      <span>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600, opacity: 0.75 }}>{hint}</span>
    </a>
  );
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: [
          "linear-gradient(180deg, rgba(30,54,80,.38), rgba(30,54,80,.62))",
          art("valley.webp") ? `url("${art("valley.webp")}")` : "linear-gradient(180deg, #5BC6EA, #7FC95A)"
        ].join(", "),
        backgroundSize: "cover",
        backgroundPosition: "center"
      }}
    >
      <div className="anim-pop" style={{ width: "100%", maxWidth: 460, display: "flex", flexDirection: "column", alignItems: "stretch", gap: 12, background: "#FFFBEC", border: "1.5px solid #DEC17A", borderRadius: 30, padding: 22, boxShadow: "0 24px 60px rgba(27,36,48,.28)" }}>
        <img src="/assets/art/title-logo.webp" alt="Охота за актами ФГИС ТП" draggable={false} style={{ width: "100%", height: "auto" }} />
        <p style={{ margin: "4px 0 4px", textAlign: "center", fontSize: 15, fontWeight: 700, color: "#415C71" }}>Выбери экран устройства:</p>
        {link("/host", "Общий экран", "Телевизор или проектор в зале", false)}
        {link("/play", "Телефон игрока", "Открывается по QR-коду с общего экрана", true)}
        {link("/control", "Пульт ведущего", "Пауза, таймер и рестарт", false)}
      </div>
    </div>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path.startsWith("/host")) return <HostScreen />;
  if (path.startsWith("/play")) return <PlayerScreen />;
  if (path.startsWith("/control")) return <ControlScreen />;
  return <Landing />;
}
