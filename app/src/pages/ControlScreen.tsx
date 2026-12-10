import type { GamePhase, RoundId } from "../../shared/types";
import { ROUNDS } from "../../shared/roster";
import { socket, useGameState } from "../lib/socket";
import HostControls from "../components/HostControls";

/** What is on the TV right now: the headline of the remote and the line under it. */
function headline(phase: GamePhase, round: RoundId): [string, string] {
  const meta = ROUNDS[round];
  switch (phase) {
    case "lobby":
      return ["Подготовка игры", "Охота за актами ФГИС ТП"];
    case "intro":
      return ["Завязка", "Акты у Никиты"];
    case "route":
      return ["Маршрут", "Четыре ловушки до актов"];
    case "brief":
      return [`Завязка раунда ${round}`, "Что сделал Муляж"];
    case "rules":
      return [`Правила раунда ${round}`, meta.title];
    case "round":
      return [`Раунд ${round} из 4`, meta.title];
    case "outcome":
      return [`Итог раунда ${round}`, meta.title];
    case "results":
      return [`Результаты раунда ${round}`, meta.title];
    case "finale":
      return ["Финал", "Акты вернулись!"];
    default:
      return ["Награды", "Доска почета"];
  }
}

/** `/control` — the host's remote as its own page (laptop, tablet or the host's phone). */
export default function ControlScreen() {
  const { state, connected } = useGameState();
  const muted = state?.hostMuted ?? false;
  const [title, sub] = state ? headline(state.phase, state.currentRound ?? 1) : ["Пульт ведущего", ""];

  return (
    <div className="page-ctl">
      <header className="page-ctl-head">
        <span className="dot" />
        Пульт ведущего
        <span className="page-ctl-status">{connected ? "На связи с сервером" : "Нет связи с сервером"}</span>
      </header>
      <main className="page-ctl-main">
        {state ? (
          <>
            <h1>{title}</h1>
            <div className="page-ctl-sub">
              {sub} · игроков: {state.players.length} из 8
            </div>
            <HostControls state={state} muted={muted} showPhase={false} onToggleMute={() => socket.emit("host:setMuted", !muted)} />
          </>
        ) : (
          <p className="page-ctl-sub">Подключаемся к серверу игры…</p>
        )}
      </main>
    </div>
  );
}
