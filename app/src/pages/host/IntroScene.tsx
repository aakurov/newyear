import type { GameState } from "../../../shared/types";
import { useReducedMotion } from "../../lib/hooks";
import { Backdrop, Btn, Panel, Txt } from "../../components/ui";
import Figure from "../../components/Figure";
import SkippyBar from "../../components/Skippy";

const BUSH_L = "/assets/art/bush-left.webp";
const BUSH_R = "/assets/art/bush-right.webp";

/** One beat of «Муляж украл акты»: who stands where and what Skippy says. */
interface Beat {
  title: string;
  skippy: string;
  nikita: "holds" | "idle" | "panic";
  /** Mr. Mulyazh's box on the stage, or null while he is out of sight */
  mulyazh: { x: number; y: number; h: number; pose: string } | null;
  /** The scene is clipped below this line (590 px, so Муляж can vanish behind the dialogue bar) */
  clipH: number;
  button?: string;
}

const BEATS: Beat[] = [
  { title: "Акты у Никиты", skippy: "Держи папку крепче, Никита: это подписанные акты ФГИС ТП!", nikita: "holds", mulyazh: null, clipH: 594 },
  { title: "Акты у Никиты", skippy: "Слева кто-то шуршит в кустах…", nikita: "idle", mulyazh: { x: 16, y: 232, h: 248, pose: "peek" }, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Муляж выхватил акты! Смотри, он у левого куста.", nikita: "panic", mulyazh: { x: 215, y: 248, h: 304, pose: "peek_folder" }, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Прыгнул через тропинку. Папка всё ещё у него!", nikita: "panic", mulyazh: { x: 646, y: 155, h: 329, pose: "jump" }, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Теперь он за правым кустом!", nikita: "panic", mulyazh: { x: 920, y: 249, h: 313, pose: "peek_left" }, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Спрятался вместе с папкой. Пойдём по его следу.", nikita: "panic", mulyazh: { x: 936, y: 449, h: 260, pose: "peek_left" }, clipH: 556 },
  { title: "Муляж украл акты!", skippy: "След ведёт к архиву. Откройте карту и найдите акты.", nikita: "idle", mulyazh: null, clipH: 594, button: "Открыть карту" }
];

export default function IntroScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const reduced = useReducedMotion();
  const step = Math.min(state.introStep, BEATS.length - 1);
  const beat = BEATS[step];
  const last = step === BEATS.length - 1;
  // His off-screen spots, so he glides in and out instead of popping.
  const m = beat.mulyazh ?? (step < 2 ? { x: 16, y: 600, h: 248, pose: "peek" } : { x: 944, y: 600, h: 260, pose: "peek_left" });

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="valley" />

      <div style={{ position: "absolute", left: 0, top: 0, width: 1280, height: beat.clipH, overflow: "hidden" }}>
        {/* Nikita with the folder; a soft shadow keeps him on the path */}
        <div style={{ position: "absolute", left: 522, top: 550, width: 222, height: 28, borderRadius: "50%", background: "rgba(66,84,59,.22)" }} />
        <Figure
          key={`nikita-${beat.nikita}`}
          id="nikita"
          pose={beat.nikita}
          cx={633}
          top={178}
          h={395}
          className={reduced ? undefined : "anim-pop"}
        />

        {/* Mr. Mulyazh creeps from the left bush to the right one */}
        <div
          style={{
            position: "absolute",
            left: m.x,
            top: m.y,
            height: m.h,
            transition: reduced ? "none" : `left ${step === 3 ? 760 : 620}ms var(--ease-in-out), top ${step === 3 ? 760 : 560}ms var(--ease-${beat.mulyazh ? "out" : "in"}), height 560ms var(--ease-out)`
          }}
        >
          <div key={`${step}-${m.pose}`} className={step === 3 && !reduced ? "anim-hop" : undefined} style={{ height: "100%" }}>
            <img
              src={`/assets/sprites/mulyazh_${m.pose}.webp`}
              alt="Мистер Муляж"
              draggable={false}
              className={step === 2 || step === 4 ? "fx-bob" : undefined}
              style={{ display: "block", height: "100%", width: "auto" }}
            />
          </div>
        </div>

        <img src={BUSH_L} alt="" draggable={false} style={{ position: "absolute", left: 0, top: 390, width: 392, height: 204 }} />
        <img src={BUSH_R} alt="" draggable={false} style={{ position: "absolute", left: 903, top: 391, width: 387, height: 202 }} />
      </div>

      {/* scene title card */}
      <Panel x={409} y={33} w={462} h={89} r={25} bg="#FFFCED" className="anim-pop">
        <div key={beat.title} className="anim-rise" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 43, fontWeight: 800, color: "#243850" }}>
          {beat.title}
        </div>
      </Panel>

      {/* Skippy narrates; the last beat opens the route */}
      <Panel x={64} y={601} w={1176} h={101} r={26} bg="#FFFCED" />
      <Panel x={36} y={605} w={88} h={93} r={27} bg="#EEE5F8" border="#B9A4CA" />
      <img src="/assets/art/skippy.webp" alt="" draggable={false} className="fx-bob" style={{ position: "absolute", left: 40, top: 606, width: 80, height: 91, transformOrigin: "50% 92%" }} />
      <Txt x={145} y={613} size={18} color="#604279">
        Скиппи
      </Txt>
      <div key={beat.skippy} className="anim-rise" style={{ position: "absolute", left: 145, top: 642, width: last ? 740 : 1054, fontSize: 25, fontWeight: 700, lineHeight: 1.2, color: "#243850" }}>
        {beat.skippy}
      </div>
      {beat.button && (
        <Btn x={1011} y={634} w={205} h={52} r={17} bg="#FFD76C" border="#D7AC50" size={20} onClick={onNext} className="anim-pop">
          {beat.button}
        </Btn>
      )}
    </div>
  );
}
