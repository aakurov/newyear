import type { GameState } from "../../../shared/types";
import { Dialogue } from "../../components/Dialogue";
import { Backdrop } from "../../components/Fx";
import { Sprite, liveClass } from "../../components/Sprite";
import { BUSH_BG, BushLayer, LOBBY_BG, MULYAZH_SPOT, NIKITA_SPOT } from "./LobbyScene";

interface IntroProps {
  state: GameState;
  onNext: () => void;
}

/** «Украли акты!» — three beats: Nikita greets → Mulyazh jumps out of the bush → the hall chants. */
export default function IntroScene({ state, onNext }: IntroProps) {
  const step = Math.min(2, state.introStep);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={LOBBY_BG} />

      {/* The villain springs out from behind the illustrated bush with the stolen folder */}
      {step >= 1 &&
        (BUSH_BG ? (
          <>
            <Sprite id="mulyazh" pose="steal" height={MULYAZH_SPOT.h} alt="Мистер Муляж" x={MULYAZH_SPOT.x} bottom={MULYAZH_SPOT.bottom} className="anim-pop-back" style={{ zIndex: 4 }} />
            <BushLayer />
          </>
        ) : (
          <Sprite id="mulyazh" pose="steal" height={MULYAZH_SPOT.h} alt="Мистер Муляж" x={MULYAZH_SPOT.x} bottom={MULYAZH_SPOT.bottom} className="anim-pop-back" />
        ))}

      {step === 2 ? (
        <Sprite id="nikita" pose="solve" height={NIKITA_SPOT.h} alt="Никита зовёт зал" x={600} bottom={NIKITA_SPOT.bottom} className={liveClass("nikita", "solve", "anim-shake")} />
      ) : (
        <Sprite
          id="nikita"
          pose={step === 0 ? "idle" : "panic"}
          height={NIKITA_SPOT.h}
          alt="Никита"
          x={NIKITA_SPOT.x}
          bottom={NIKITA_SPOT.bottom}
          className="anim-pop"
        />
      )}

      {step === 2 && (
        <div className="comic-card anim-pop-back" style={{ position: "absolute", left: 840, top: 330, width: 900, padding: "26px 40px 34px", textAlign: "center", zIndex: 12, background: "#FCD34D" }}>
          <div style={{ fontSize: 30, fontWeight: 1000 }}>ЗАЛ, КРИЧИМ ХОРОМ:</div>
          <div className="anim-urgent" style={{ fontSize: 88, fontWeight: 1000, lineHeight: 1.05, letterSpacing: "0.01em", marginTop: 6 }}>МУЛЯЖ, НЕ ДЕПЛОЙ!</div>
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 10 }}>📣 Чем громче — тем быстрее откроется карта!</div>
        </div>
      )}

      <div style={{ position: "absolute", left: 120, top: 812, width: 1680, zIndex: 12 }}>
        {step === 0 && (
          <Dialogue
            speakerId="nikita"
            nameTag="НИКИТА {ГОСТ ОН}"
            tagColor="#2563EB"
            text="Ребята, привет! Мы сдали ФГИС ТП! Осталось только залить подписанные акты…"
            action={<NextButton label="ДАЛЕЕ →" onClick={onNext} />}
          />
        )}
        {step === 1 && (
          <Dialogue
            speakerId="mulyazh"
            nameTag="МИСТЕР МУЛЯЖ «НЕ ПО ГОСТУ!»"
            tagColor="#7C3AED"
            text="Ха-ха! А я переписал вам фронтенд на костылях и забрал акты! Теперь пройдите мой UX, если выживете!"
            action={<NextButton label="ДАЛЕЕ →" onClick={onNext} />}
          />
        )}
        {step === 2 && (
          <Dialogue
            speakerId="nikita"
            nameTag="НИКИТА {ГОСТ ОН}"
            tagColor="#2563EB"
            text="Не сработало… Он уже в мастере! Погнали за ним — вот карта его IT-ловушек!"
            action={<NextButton label="НА КАРТУ! 🗺️" onClick={onNext} />}
          />
        )}
      </div>
    </div>
  );
}

function NextButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="comic-btn" type="button" onClick={onClick} style={{ background: "#22C55E", color: "#fff", padding: "16px 30px", fontSize: 26, whiteSpace: "nowrap", flex: "none" }}>
      {label}
    </button>
  );
}
