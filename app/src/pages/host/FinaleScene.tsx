import type { GameState } from "../../../shared/types";
import { Backdrop, Btn, INK, Panel, Txt } from "../../components/ui";
import Figure from "../../components/Figure";
import { Confetti } from "../../components/Fx";
import { ActsFolder } from "./OutcomeScene";

/** «Акты вернулись!» — Nikita holds the folder, Муляж is caught, confetti falls. */
export default function FinaleScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const survivors = state.finale?.survivors ?? state.players.filter((p) => p.alive);
  // Nikita brings the acts back (the mockup); if a trap caught him, the best surviving colleague does.
  const nikita = state.players.find((p) => p.characterId === "nikita");
  const hero = nikita?.alive ? nikita : ([...survivors].sort((a, b) => b.score - a.score)[0] ?? nikita ?? state.players[0]);
  const heroId = hero?.characterId ?? "nikita";

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="r4" />
      <Figure id={heroId} pose="idle" cx={738} top={157} h={460} className="anim-pop" alt={hero?.shortName ?? "Команда"} />
      <ActsFolder x={738} y={374} />
      <Figure id="mulyazh" pose="caught" cx={1074.5} top={117} h={502} className="anim-pop" alt="Мистер Муляж" />

      <Panel x={40} y={82} w={536} h={321} r={34} bg="#FFF9EA" border="#DFC885" className="anim-pop">
        <div className="anim-rise" style={{ position: "absolute", left: 30, top: 26, width: 475, fontSize: 56, fontWeight: 800, lineHeight: 66 / 56, color: INK.scene, whiteSpace: "pre-line" }}>
          {"Акты\nвернулись!"}
        </div>
        <div className="anim-rise" style={{ position: "absolute", left: 32, top: 196, width: 472, fontSize: 23, fontWeight: 600, lineHeight: 27 / 23, color: INK.body, whiteSpace: "pre-line" }}>
          {"Команда прошла маршрут\nи забрала подписанные акты."}
        </div>
      </Panel>

      <Panel x={40} y={628} w={1200} h={64} r={24} bg="#FFF9EA" border="#DFCB9F" className="anim-rise">
        <Txt x={27} y={15} size={26} color={INK.scene}>
          Выжившие получают приз. Номинации — всей команде.
        </Txt>
      </Panel>
      <Btn x={1010} y={635} w={201} h={50} r={16} bg="#FFD568" border="#E7B755" bw={1} size={17} onClick={onNext} className="anim-pop" style={{ animationDelay: "240ms" }}>
        К наградам
      </Btn>
      <Confetti active />
    </div>
  );
}
