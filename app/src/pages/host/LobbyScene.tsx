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

const PATROL = [
  { beat: "hidden", ms: 1400 },
  { beat: "rustle-left", ms: 480 },
  { beat: "peek-left", ms: 2400 },
  { beat: "leap", ms: 1000 },
  { beat: "rustle-right", ms: 480 },
  { beat: "peek-right", ms: 2400 },
  { beat: "duck", ms: 420 }
] as const;

function LobbyPatrol({ reduced }: { reduced: boolean }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => setStep((step + 1) % PATROL.length), PATROL[step].ms);
    return () => window.clearTimeout(timer);
  }, [reduced, step]);

  const beat = reduced ? "still" : PATROL[step].beat;
  const isRight = beat === "peek-right" || beat === "duck";
  const pose = beat === "leap" ? "jump" : isRight ? "peek_left" : "peek_folder";
  const showMulyazh = beat === "still" || beat.startsWith("peek") || beat === "leap" || beat === "duck";

  return (
    <div className="lobby-patrol" aria-hidden="true">
      {showMulyazh && (
        <img
          key={beat}
          src={`/assets/sprites/mulyazh_${pose}.webp`}
          alt=""
          draggable={false}
          className={`lobby-patrol-mulyazh lobby-patrol-${beat}`}
        />
      )}
      <img src={BUSH_L} alt="" draggable={false} className={`lobby-bush lobby-bush-left${beat === "rustle-left" ? " lobby-bush-rustle" : ""}`} />
      <img src={BUSH_R} alt="" draggable={false} className={`lobby-bush lobby-bush-right${beat === "rustle-right" ? " lobby-bush-rustle" : ""}`} />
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

      <LobbyPatrol reduced={reduced} />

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
