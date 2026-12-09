import type { GameState, OutcomeInfo, PlayerState } from "../../../shared/types";
import { Backdrop, Btn, Fit, INK, Panel, Txt, fitSize } from "../../components/ui";
import Figure from "../../components/Figure";
import SkippyBar from "../../components/Skippy";

/** The gold folder with the signed acts standing on the floor, with its shadow and label. */
export function ActsFolder({ x = 633, y = 374 }: { x?: number; y?: number }) {
  return (
    <>
      <div style={{ position: "absolute", left: x + 59, top: 548, width: 135, height: 20, borderRadius: "50%", background: "rgba(46,40,56,.27)" }} />
      <Fit src="/assets/art/acts-folder.webp" x={x} y={y} w={240} h={194} />
      <Txt x={x + 90.5} y={y + 89.5} w={75} size={14} weight={900} color="#543C2C" align="center" lh={17 / 14}>
        АКТЫ
      </Txt>
    </>
  );
}

const byId = (state: GameState, id: string | null | undefined): PlayerState | undefined => state.players.find((p) => p.playerId === id);

/** Round 1 has its own outcome card: a wide headline card over the valley and the colleagues of the trap. */
function FirstRound({ state, o, onNext }: { state: GameState; o: OutcomeInfo; onNext: () => void }) {
  const ok = o.type === "success";
  const shown = state.trappedIds.map((id) => byId(state, id)).filter((p): p is PlayerState => Boolean(p));
  // Two long patronymics would have to shrink the headline to a caption: the mockup's own
  // «Ловушка открылась» stays, the freed colleagues are right there in the scene.
  const headline = ok && fitSize(o.headline, 52, 640) < 44 ? "Ловушка открылась" : o.headline;
  // The victory loop is a jump of about 75 px inside a taller frame: the mockup's standing spot
  // would send the heads behind the headline card at the top of the leap, so the pair stands lower.
  const JUMP_SINK = 46;
  const pair = ok
    ? [
        { cx: 373.5, bottom: 558 + JUMP_SINK, h: 340 },
        { cx: 633.5, bottom: 561 + JUMP_SINK, h: 350 }
      ]
    : [
        { cx: 347.5, bottom: 561, h: 337 },
        { cx: 613.5, bottom: 565, h: 347 }
      ];
  const lone = ok ? { cx: 504, bottom: 560 + JUMP_SINK, h: 345 } : { cx: 480, bottom: 563, h: 342 };

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="r1" />
      {shown.map((p, i) => {
        const slot = shown.length >= 2 ? pair[i] : lone;
        return <Figure key={p.playerId} id={p.characterId} pose={ok ? "victory" : "panic"} cx={slot.cx} bottom={720 - slot.bottom} h={slot.h} className="anim-pop" alt={p.shortName} />;
      })}
      <Figure id="mulyazh" pose={ok ? "caught" : "press"} cx={ok ? 1073.5 : 1053} top={ok ? 173 : 174} h={ok ? 385 : 386} className="anim-pop" alt="Мистер Муляж" />

      <Panel x={42} y={ok ? 46 : 45} w={ok ? 696 : 718} h={ok ? 162 : 155} r={ok ? 31 : 29} border="#E7C978" className="anim-pop">
        <div
          key={headline}
          className="anim-rise"
          style={{ position: "absolute", left: ok ? 28 : 24, top: ok ? 25 : 22, right: 28, fontSize: fitSize(headline, ok ? 52 : 54, ok ? 640 : 664), fontWeight: 800, lineHeight: 1.15, color: INK.tv, whiteSpace: "nowrap" }}
        >
          {headline}
        </div>
        <div
          key={o.sub}
          className="anim-rise"
          style={{ position: "absolute", left: ok ? 30 : 26, top: ok ? 100 : 95, right: 28, fontSize: fitSize(o.sub, ok ? 27 : 24, ok ? 640 : 664), fontWeight: ok ? 800 : 700, lineHeight: 1.2, color: ok ? INK.good : INK.danger, whiteSpace: "nowrap" }}
        >
          {o.sub}
        </div>
      </Panel>

      {ok ? <SkippyBar text={o.skippy} x={94} y={611} w={1146} h={102} size={25} /> : <SkippyBar text={o.skippy} x={87} y={601} w={1153} h={100} size={24} />}
      <Btn x={997} y={ok ? 649 : 644} w={219} h={ok ? 42 : 43} r={ok ? 16 : 14} bg="#FFD76C" bw={0} size={ok ? 19 : 18} weight={ok ? 800 : 700} onClick={onNext} className="anim-pop" style={{ animationDelay: "260ms" }}>
        К результатам
      </Btn>
    </div>
  );
}

/** Rounds 2–4: a scene plate on the left, the hero of the round in the middle, Муляж's reaction on the right. */
function Plate({ state, o, onNext }: { state: GameState; o: OutcomeInfo; onNext: () => void }) {
  const ok = o.type === "success";
  const fallen = o.eliminatedIds.map((id) => byId(state, id)).filter((p): p is PlayerState => Boolean(p));
  const missed = o.rows.filter((r) => !r.eliminated && r.timeSec === null).map((r) => byId(state, r.playerId));
  // Success: the fastest colleague celebrates. Failure: whoever the trap caught (or who missed).
  const hero = ok ? byId(state, o.firstDoneId) : fallen[0] ?? missed[0] ?? undefined;
  const second = ok ? undefined : fallen[1] ?? missed[1] ?? undefined;

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name={`r${o.roundId}`} />
      {second && <Figure id={second.characterId} pose="panic" cx={820} bottom={720 - 600} h={430} className="anim-pop" alt={second.shortName} />}
      {hero ? (
        <Figure id={hero.characterId} pose={ok ? "victory" : "panic"} cx={956} bottom={720 - 623} h={503} className="anim-pop" alt={hero.shortName} />
      ) : (
        <Figure id="mulyazh" pose="smug" cx={956} bottom={720 - 623} h={503} className="anim-pop" alt="Мистер Муляж" />
      )}
      {o.roundId === 4 && <ActsFolder />}
      <Figure id="mulyazh" pose={ok ? "caught" : "smug"} cx={1142.5} top={274} h={337} className="anim-pop" alt="Мистер Муляж" />

      <Panel x={40} y={82} w={536} h={321} r={34} bg={ok ? "#EFF8E0" : "#FFF0D9"} border="#DFC885" className="anim-pop">
        <div key={o.headline} className="anim-rise" style={{ position: "absolute", left: 30, top: 26, width: 475, fontSize: fitSize(o.headline, 56, 475), fontWeight: 800, lineHeight: 66 / 56, color: INK.scene, whiteSpace: "pre-line" }}>
          {o.headline}
        </div>
        <div key={o.sub} className="anim-rise" style={{ position: "absolute", left: 32, top: 196, width: 472, fontSize: fitSize(o.sub, 23, 472, 17), fontWeight: 600, lineHeight: 27 / 23, color: INK.body, whiteSpace: "pre-line" }}>
          {o.sub}
        </div>
      </Panel>

      <Panel x={40} y={628} w={1200} h={64} r={24} bg="#FFF9EA" border="#DFCB9F" className="anim-rise">
        <Txt x={27} y={15} size={26} color={INK.scene}>
          К таблице времени и очков
        </Txt>
      </Panel>
      <Btn x={1007} y={635} w={204} h={50} r={16} bg="#FFD568" border="#E7B755" bw={1} size={17} onClick={onNext} className="anim-pop" style={{ animationDelay: "240ms" }}>
        К результатам
      </Btn>
    </div>
  );
}

/** What the round came to, right after the timer: who is free, who is out, and who was first. */
export default function OutcomeScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const o = state.lastOutcome;
  if (!o) return null;
  return o.roundId === 1 ? <FirstRound state={state} o={o} onNext={onNext} /> : <Plate state={state} o={o} onNext={onNext} />;
}
