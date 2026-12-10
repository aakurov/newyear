import type { GameState, RoundId } from "../../../shared/types";
import { ROUND_IDS, ROUNDS, clock, joinNames } from "../../../shared/roster";
import { ROUNDS_BRIEF } from "../../../shared/games";
import { Backdrop, Btn, Fit, INK, Panel, Txt } from "../../components/ui";
import { TickIcon } from "../../components/icons";

const GO_LABEL: Record<RoundId, string> = { 1: "К созвонам", 2: "К капче", 3: "К серверной", 4: "К замечаниям" };

/**
 * «Четыре ловушки до актов» — the route board before every round. It stays on the TV through the
 * three beats the phones get (the route itself, «Что сделал Муляж», the rules with the countdown),
 * and names the round's context and who is in the trap from the start.
 */
export default function RouteScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const current = state.currentRound ?? 1;
  const brief = ROUNDS_BRIEF[current];
  const trapped = state.players.filter((p) => state.trappedIds.includes(p.playerId));
  // the portraits of the trapped colleagues, the second one partly over the first
  const facesW = trapped.length ? 44 + 34 * (trapped.length - 1) : 0;
  const facesX = 8;
  const trapTextX = facesX + facesW + (trapped.length ? 12 : 0);

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="valley" />
      <div style={{ position: "absolute", left: 0, top: 0, width: 919, height: 5, background: "#9D692B" }} />

      <Panel x={48} y={46} w={956} h={111} r={30} bg="#FFF9EA" border="#E6C77E" className="anim-pop">
        <Txt x={28} y={18} size={57} color={INK.scene}>
          Четыре ловушки до актов
        </Txt>
      </Panel>

      {ROUND_IDS.map((id, k) => {
        const meta = ROUNDS[id];
        const x = 48 + 303 * k;
        const isCurrent = id === current;
        const isPassed = id < current;
        return (
          <Panel
            key={id}
            x={x}
            y={194}
            w={274}
            h={287}
            r={21}
            bg="#FFFEF7"
            border={isCurrent ? "#4C865F" : "#E6C77E"}
            bw={isCurrent ? 2.5 : 1}
            className="anim-rise"
            style={{ animationDelay: `${80 + 70 * k}ms` }}
          >
            <Fit src={`/assets/bg/${id === 1 ? "r1" : id === 2 ? "r2" : id === 3 ? "r3" : "r4"}.webp`} x={8} y={8} w={258} h={195} style={{ borderRadius: 13, opacity: isPassed ? 0.82 : 1 }} />
            <Txt x={14} y={220} w={246} size={27} color={isCurrent ? "#21583C" : INK.scene}>
              {meta.short}
            </Txt>
            <div
              className={isCurrent ? "fx-bob" : undefined}
              style={{
                position: "absolute",
                left: 109,
                top: 309,
                width: 50,
                height: 50,
                borderRadius: "50%",
                background: isPassed ? "#C5E9A9" : "#FFD568",
                border: `2px solid ${isPassed ? "#4C865F" : "#9D692B"}`,
                display: "grid",
                placeItems: "center",
                fontSize: 26,
                fontWeight: 800,
                color: INK.scene
              }}
            >
              {isPassed ? <TickIcon size={20} color="#245A3D" /> : id}
            </div>
            {isCurrent && (
              <div className="anim-rise" style={{ position: "absolute", left: 168, top: 322, padding: "3px 12px", borderRadius: 999, background: "#E5F5D9", border: "1.5px solid #4C865F", fontSize: 16, fontWeight: 800, color: "#21583C", whiteSpace: "nowrap" }}>
                сейчас
              </div>
            )}
          </Panel>
        );
      })}

      {/* what the phones are showing, beat by beat; «Дальше» brings the next beat */}
      {state.phase === "brief" ? (
        <Panel key="brief" x={48} y={606} w={395} h={57} r={14} bg="#FFF9EA" border="#E6C77E" className="anim-pop">
          <Txt x={17} y={15} w={361} size={22} style={{ fontVariantNumeric: "tabular-nums" }}>
            {`Завязка на телефонах · ${clock(state.timerLeft)}`}
          </Txt>
        </Panel>
      ) : state.phase === "rules" ? (
        <Panel key="rules" x={48} y={606} w={395} h={57} r={14} bg="#FFF9EA" border="#E6C77E" className="anim-pop">
          <Txt x={17} y={15} w={361} size={22} style={{ fontVariantNumeric: "tabular-nums" }}>
            {`Правила на телефонах · ${clock(state.timerLeft)}`}
          </Txt>
        </Panel>
      ) : (
        <Btn x={48} y={606} w={224} h={57} r={12} bg="#FFD568" size={16} onClick={onNext} className="anim-rise" style={{ animationDelay: "380ms" }}>
          {GO_LABEL[current]}
        </Btn>
      )}

      {/* the round's context and whom Mr. Mulyazh trapped, for the whole hall to see before the round */}
      {(trapped.length > 0 || state.phase !== "route") && (
        <Panel x={459} y={606} w={545} h={57} r={14} bg="#FFF3EA" border="#E2ADA0" className="anim-pop" style={{ animationDelay: "420ms" }}>
          {trapped.map((p, i) => (
            <img
              key={p.playerId}
              src={p.portraitUrl}
              alt=""
              draggable={false}
              style={{ position: "absolute", left: facesX + 34 * i, top: 6.5, width: 44, height: 44, borderRadius: "50%", border: "2px solid #E2ADA0", background: "#FFFEF7" }}
            />
          ))}
          {trapped.length > 0 && (
            <Txt x={trapTextX} y={5} size={20} color={INK.danger}>
              {`В ловушке: ${joinNames(trapped)}`}
            </Txt>
          )}
          <Txt x={trapTextX} y={30} w={545 - trapTextX - 14} size={17} weight={700} color={INK.sub} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {brief.title}
          </Txt>
        </Panel>
      )}
    </div>
  );
}
