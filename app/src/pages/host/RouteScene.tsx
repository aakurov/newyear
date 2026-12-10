import type { GameState, RoundId } from "../../../shared/types";
import { ROUND_IDS, ROUNDS, clock } from "../../../shared/roster";
import { Backdrop, Btn, Fit, INK, Panel, Txt } from "../../components/ui";
import { TickIcon } from "../../components/icons";

const GO_LABEL: Record<RoundId, string> = { 1: "К созвонам", 2: "К капче", 3: "К серверной", 4: "К замечаниям" };

/** «Четыре ловушки до актов» — the route board shown before every round; the next trap is marked. */
export default function RouteScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const current = state.currentRound ?? 1;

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

      {state.phase === "rules" ? (
        <Panel x={48} y={606} w={395} h={57} r={14} bg="#FFF9EA" border="#E6C77E" className="anim-pop">
          <Txt x={17} y={15} w={361} size={22} style={{ fontVariantNumeric: "tabular-nums" }}>
            Правила на телефонах · {clock(state.timerLeft)}
          </Txt>
        </Panel>
      ) : (
        <Btn x={48} y={606} w={224} h={57} r={12} bg="#FFD568" size={16} onClick={onNext} className="anim-rise" style={{ animationDelay: "380ms" }}>
          {GO_LABEL[current]}
        </Btn>
      )}
    </div>
  );
}
