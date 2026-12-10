import { useEffect, useState, type CSSProperties } from "react";
import type { GameState, RoundId } from "../../../shared/types";
import { ROUNDS_BRIEF } from "../../../shared/games";
import { SKIPPY_ART, clock } from "../../../shared/roster";
import { HEADS, PhoneHead } from "./PhoneUi";
import { usePreload } from "../../lib/hooks";

/** Art the mini-game opens with, warmed while the player reads the rules. */
const GAME_ART: Record<RoundId, string[]> = {
  1: ["/assets/ui/jira_badge.webp", "/assets/ui/calendar_bell.webp"],
  2: ["/assets/ui/crutch.webp", "/assets/rounds/handbook.webp", "/assets/rounds/operations-log.webp", "/assets/rounds/clients.webp", "/assets/ui/leaf.webp", "/assets/ui/cat.webp"],
  3: ["/assets/ui/server_plug.webp", "/assets/ui/power_bolt.webp"],
  4: ["/assets/chase/mulyazh-run.webp", "/assets/chase/mulyazh-tapped.webp", "/assets/chase/client-man.webp", "/assets/chase/client-woman.webp", "/assets/chase/folder.webp", "/assets/chase/inbox.webp"]
};

/**
 * The two screens before every round: «Что сделал Муляж» (the server keeps it 5.5 seconds; «К правилам»
 * shows the rules to this one phone earlier, the start stays common) and «Ожидание старта» — the
 * rules and the ten-second countdown the server runs for everyone.
 */
export default function RoundStart({ state }: { state: GameState }) {
  const round = (state.currentRound ?? 1) as RoundId;
  const brief = ROUNDS_BRIEF[round];
  const [bg, line] = HEADS.round[round - 1].split("|");
  const [view, setView] = useState<"brief" | "rules">(state.phase === "rules" ? "rules" : "brief");
  // The server's switch to the rules brings along everyone who did not tap ahead.
  useEffect(() => {
    if (state.phase === "rules") setView("rules");
  }, [state.phase]);
  usePreload([...GAME_ART[round], brief.art, SKIPPY_ART]);
  const rules = view === "rules";

  return (
    <>
      <PhoneHead bg={bg} line={line} title={`Раунд ${round} из 4`} right={rules ? "Ожидание старта" : "Перед стартом"} rightStyle={{ color: brief.ink }} />
      {/* keyed by the view: the blocks rise in again when the briefing gives way to the rules */}
      <main key={view} className={`p-start stagger${rules ? " p-start-rules" : ""}`} style={{ "--tint": brief.tint, "--ink": brief.ink } as CSSProperties}>
        <h1>{rules ? brief.rulesTitle : brief.title}</h1>
        {rules && <p className="p-start-sub">{brief.rulesSub}</p>}
        <div className="p-start-art" style={{ background: brief.tint }}>
          <img src={brief.art} alt="" draggable={false} />
        </div>

        {rules ? (
          <>
            <section className="p-start-how" aria-labelledby="round-rules-heading">
              <div className="p-start-how-head">
                <img className="p-start-skippy" src={SKIPPY_ART} alt="" draggable={false} />
                <h2 id="round-rules-heading">Скиппи · Как играть</h2>
              </div>
              <ol>
                <li>{brief.steps[0]}</li>
                <li>{brief.steps[1]}</li>
                <li>{brief.steps[2]}</li>
              </ol>
            </section>
            {/* the countdown exists only once the server has started it for everyone */}
            {state.phase === "rules" && (
              <div className="p-start-countdown" style={{ background: brief.tint }} role="timer" aria-live="off">
                Старт через <b>{clock(state.timerLeft)}</b>
              </div>
            )}
          </>
        ) : (
          <>
            <aside className="p-start-skippy-card">
              <img className="p-start-skippy" src={SKIPPY_ART} alt="" draggable={false} />
              <div>
                <b>Скиппи</b>
                <p>{brief.skippy}</p>
              </div>
            </aside>
            <button type="button" className="p-start-next" style={{ background: brief.tint }} onClick={() => setView("rules")}>
              К правилам <span aria-hidden="true">→</span>
            </button>
          </>
        )}
      </main>
    </>
  );
}
