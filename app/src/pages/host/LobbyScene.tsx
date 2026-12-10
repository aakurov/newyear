import { useEffect, useState } from "react";
import type { GameState } from "../../../shared/types";
import { CHARACTERS } from "../../../shared/roster";
import { useReducedMotion } from "../../lib/hooks";
import { Backdrop, Btn, INK, Panel, Portrait, Txt } from "../../components/ui";
import Figure from "../../components/Figure";
import { TickIcon } from "../../components/icons";

const LOGO = "/assets/art/title-logo.webp";
const BUSH_L = "/assets/art/bush-left.webp";
const BUSH_R = "/assets/art/bush-right.webp";

/** Mr. Mulyazh's patrol: up behind the left bush, one leap over the path, down behind the right one. */
type Patrol = "hidden" | "rise" | "peekLeft" | "leap" | "peekRight" | "duck";
const NEXT: Record<Patrol, Patrol> = { hidden: "rise", rise: "peekLeft", peekLeft: "leap", leap: "peekRight", peekRight: "duck", duck: "hidden" };
const HOLD_MS: Record<Patrol, number> = { hidden: 1500, rise: 700, peekLeft: 3000, leap: 1050, peekRight: 3000, duck: 650 };
/** Where he stands in each beat: centre x, top and height on the stage, and the cut-out to show. */
const SPOT: Record<Patrol, { cx: number; top: number; h: number; pose: string }> = {
  hidden: { cx: 154, top: 372, h: 205, pose: "peek_folder" }, // entirely behind the left bush
  rise: { cx: 154, top: 232, h: 205, pose: "peek_folder" },
  peekLeft: { cx: 154, top: 232, h: 205, pose: "peek_folder" },
  leap: { cx: 834, top: 251, h: 261, pose: "jump" }, // lands behind the right bush
  peekRight: { cx: 834, top: 251, h: 213, pose: "peek_left" },
  duck: { cx: 860, top: 400, h: 213, pose: "peek_left" } // entirely behind the right bush
};

function usePatrol(reduced: boolean): Patrol {
  const [phase, setPhase] = useState<Patrol>(reduced ? "peekLeft" : "hidden");
  useEffect(() => {
    if (reduced) {
      setPhase("peekLeft");
      return;
    }
    const t = window.setTimeout(() => setPhase(NEXT[phase]), HOLD_MS[phase]);
    return () => window.clearTimeout(t);
  }, [phase, reduced]);
  return phase;
}

function PatrolFigure({ reduced }: { reduced: boolean }) {
  const phase = usePatrol(reduced);
  const spot = SPOT[phase];
  // He only glides while rising, leaping and ducking; the way back to the left bush happens out of sight.
  const moving = phase === "rise" || phase === "leap" || phase === "duck";
  return (
    <div
      style={{
        position: "absolute",
        left: spot.cx,
        top: spot.top,
        height: spot.h,
        transform: "translateX(-50%)",
        transition: moving ? `left ${phase === "leap" ? 1000 : 600}ms var(--ease-in-out), top ${phase === "leap" ? 1000 : 600}ms var(--ease-${phase === "duck" ? "in" : "out"}), height 600ms var(--ease-out)` : "none"
      }}
    >
      <div key={phase} className={phase === "leap" ? "anim-hop" : undefined} style={{ height: "100%" }}>
        <img
          src={`/assets/sprites/mulyazh_${spot.pose}.webp`}
          alt="Мистер Муляж"
          draggable={false}
          className={phase === "peekLeft" || phase === "peekRight" ? "fx-bob" : undefined}
          style={{ display: "block", height: "100%", width: "auto", transformOrigin: "50% 100%" }}
        />
      </div>
    </div>
  );
}

export default function LobbyScene({
  state,
  qrDataUrl,
  joinUrl,
  onStart
}: {
  state: GameState;
  qrDataUrl: string;
  joinUrl: string;
  onStart: () => void;
}) {
  const reduced = useReducedMotion();
  const count = state.players.length;
  let link = "Сканируй камерой телефона";
  if (joinUrl) {
    try {
      const u = new URL(joinUrl);
      link = u.host + u.pathname;
    } catch {
      link = joinUrl;
    }
  }

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0, fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif' }}>
      <Backdrop name="valley" />

      {/* the top 460 px are the scene; below it the team bar and the roster take over */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1280, height: 460, overflow: "hidden" }}>
        <PatrolFigure reduced={reduced} />
        <img src={BUSH_L} alt="" draggable={false} style={{ position: "absolute", left: 10, top: 338, width: 294, height: 176 }} />
        <img src={BUSH_R} alt="" draggable={false} style={{ position: "absolute", left: 656, top: 338, width: 295, height: 176 }} />
      </div>

      <img src={LOGO} alt="Охота за актами ФГИС ТП" draggable={false} className="anim-pop" style={{ position: "absolute", left: 48, top: 18, width: 640, height: 164, objectFit: "contain" }} />

      <Panel x={72} y={186} w={380} h={36} r={15} bg="#FFF8E6" border="#DDC28B" className="anim-rise">
        <Txt x={17} y={7} w={352} size={19} weight={700} color="#374F56">
          Займите свое место в команде
        </Txt>
      </Panel>

      {/* join card: a live QR of the host's link */}
      <Panel x={937} y={39} w={297} h={391} r={29} bg="#FFFCED" className="anim-pop">
        <div style={{ position: "absolute", left: 35, top: 31, width: 227, height: 227, borderRadius: 16, background: "#FFF8E6", display: "grid", placeItems: "center", overflow: "hidden" }}>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR-код для подключения" draggable={false} style={{ width: 215, height: 215, display: "block" }} />
          ) : (
            <div className="anim-blink" style={{ width: 215, height: 215, borderRadius: 12, background: "#F1E6C9" }} />
          )}
        </div>
        <Txt x={17} y={279} w={263} size={29} color="#243850" align="center">
          Подключайтесь
        </Txt>
        <Txt x={8} y={334} w={281} size={15} weight={700} color="#4E6675" align="center" style={{ overflowWrap: "anywhere" }}>
          {link}
        </Txt>
      </Panel>

      <Panel x={48} y={460} w={1184} h={65} r={22} bg="#FFFCED">
        <Txt x={21} y={17} w={600} size={26} color="#243850">
          {count} из 8 в игре
        </Txt>
        <Btn x={951} y={8} w={219} h={50} r={14} bg="#FFD76C" border="#E1AE4C" size={20} onClick={onStart} disabled={count === 0} title={count === 0 ? "Дождитесь первого игрока или добавьте бота в пульте" : "Начать игру"}>
          В прод!
        </Btn>
      </Panel>

      {/* one card per employee; joined ones turn green with a tick */}
      {CHARACTERS.map((c, i) => {
        const joined = state.players.find((p) => p.characterId === c.id);
        const x = 50 + 148 * i;
        return (
          <Panel
            key={c.id}
            x={x}
            y={546}
            w={133}
            h={121}
            r={19}
            bg={joined ? "#E5F5D9" : "#FFFCED"}
            border={joined ? "#4C865F" : "#D4C6A8"}
            bw={joined ? 2 : 1.5}
            className={joined ? "anim-pop" : undefined}
          >
            <Portrait id={c.id} x={43} y={7} size={44} pad={joined ? "#C7E7C0" : "#E0F0F2"} padSize={46} />
            {joined && (
              <>
                <div style={{ position: "absolute", left: 103, top: 7, width: 22, height: 22, borderRadius: 11, background: "#246044", display: "grid", placeItems: "center" }}>
                  <TickIcon size={12} />
                </div>
                {!joined.connected && (
                  <div title="Связь потеряна" style={{ position: "absolute", left: 103, top: 33, width: 22, height: 22, borderRadius: 11, background: "#DC2626", color: "#fff", fontSize: 15, fontWeight: 800, display: "grid", placeItems: "center", lineHeight: 1 }}>
                    !
                  </div>
                )}
              </>
            )}
            <Txt x={2} y={59} w={129} size={15} color={joined ? INK.tv : "#243850"} align="center" style={{ overflowWrap: "anywhere" }}>
              {c.shortName}
            </Txt>
            {joined ? (
              <Txt x={2} y={84} w={129} size={15} color="#21583C" align="center">
                В игре
              </Txt>
            ) : (
              <Txt x={2} y={87} w={129} size={13} weight={700} color="#4E6675" align="center">
                Свободно
              </Txt>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
