import type { GameState } from "../../../shared/types";
import { useReducedMotion } from "../../lib/hooks";
import { Backdrop, Btn, Panel, Txt } from "../../components/ui";
import Figure from "../../components/Figure";
import SkippyBar from "../../components/Skippy";

const BUSH_L = "/assets/art/bush-left.webp";
const BUSH_R = "/assets/art/bush-right.webp";
/** The snatch itself as one illustrated vignette: Nikita recoils, Муляж dashes off with the folder. */
const SNATCH_ART = "/assets/art/scene-acts-snatch.webp";
/** The beat it is shown on (between the title card and Skippy's bar). */
const SNATCH = 2;
const SNATCH_BOX = { x: 201, y: 147, w: 878, h: 436 };

/** One beat of «Муляж украл акты»: who stands where and what Skippy says. */
interface Beat {
  title: string;
  skippy: string;
  /** Nikita's pose, or null while the snatch vignette shows him */
  nikita: "holds" | "idle" | "panic" | null;
  /** Mr. Mulyazh's box on the stage, or null while he is out of sight */
  mulyazh: { x: number; y: number; h: number; pose: string } | null;
  /** The scene is clipped below this line (590 px, so Муляж can vanish behind the dialogue bar) */
  clipH: number;
  button?: string;
}

const JUMP = { x: 646, y: 155, h: 277, pose: "jump" };
const LURK = { x: 16, y: 232, h: 248, pose: "peek" };
const OFF_LEFT = { ...LURK, y: 600 };
const OFF_RIGHT = { x: 944, y: 600, h: 260, pose: "peek_left" };

const BEATS: Beat[] = [
  { title: "Акты у Никиты", skippy: "Держи папку крепче, Никита: это подписанные акты ФГИС ТП!", nikita: "holds", mulyazh: null, clipH: 594 },
  { title: "Акты у Никиты", skippy: "Слева кто-то шуршит в кустах…", nikita: "idle", mulyazh: LURK, clipH: 594 },
  // The vignette carries both characters: Nikita and Муляж step aside for it.
  { title: "Муляж украл акты!", skippy: "Муляж выхватил акты! Удирает с папкой — скорее за ним!", nikita: null, mulyazh: null, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Прыгнул через тропинку. Папка всё ещё у него!", nikita: "panic", mulyazh: JUMP, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Теперь он за правым кустом!", nikita: "panic", mulyazh: { x: 920, y: 249, h: 313, pose: "peek_left" }, clipH: 594 },
  { title: "Муляж украл акты!", skippy: "Спрятался вместе с папкой. Пойдём по его следу.", nikita: "panic", mulyazh: { x: 936, y: 449, h: 260, pose: "peek_left" }, clipH: 556 },
  { title: "Муляж украл акты!", skippy: "След ведёт к архиву. Откройте карту и найдите акты.", nikita: "idle", mulyazh: null, clipH: 594, button: "Открыть карту" }
];

export default function IntroScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const reduced = useReducedMotion();
  const step = Math.min(state.introStep, BEATS.length - 1);
  const beat = BEATS[step];
  const last = step === BEATS.length - 1;
  const snatch = step === SNATCH;
  // His off-screen spots, so he glides in and out instead of popping. On the snatch beat he keeps
  // his place behind the left bush (hidden): the next beat is a leap from there over the path.
  const m = beat.mulyazh ?? (step < SNATCH ? OFF_LEFT : step === SNATCH ? LURK : OFF_RIGHT);
  // The vignette comes in from the left (where he lurked) and leaves to the right, after him.
  const drift = reduced ? 0 : step < SNATCH ? -72 : step > SNATCH ? 96 : 0;
  // On the snatch beat Nikita keeps his last pose: he fades out with it instead of vanishing.
  const nikitaPose = beat.nikita ?? BEATS[Math.max(0, step - 1)].nikita ?? "idle";

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="valley" />

      <div style={{ position: "absolute", left: 0, top: 0, width: 1280, height: beat.clipH, overflow: "hidden" }}>
        {/* Nikita with the folder; a soft shadow keeps him on the path.
            He fades out for the vignette; the pose change brings him back with its own pop. */}
        <div style={{ position: "absolute", inset: 0, opacity: snatch ? 0 : 1, transition: snatch ? "opacity var(--dur-fast) var(--ease-out)" : "none", pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 522, top: 550, width: 222, height: 28, borderRadius: "50%", background: "rgba(66,84,59,.22)" }} />
          <Figure
            key={`nikita-${nikitaPose}`}
            id="nikita"
            pose={nikitaPose}
            cx={633}
            top={178}
            h={395}
            className={reduced ? undefined : "anim-pop"}
          />
        </div>

        {/* Mr. Mulyazh creeps from the left bush to the right one */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: m.h,
            transform: `translate3d(${m.x}px, ${m.y}px, 0)`,
            opacity: snatch ? 0 : 1,
            transition: reduced
              ? "none"
              : `transform ${step === SNATCH + 1 ? 760 : 620}ms var(--ease-in-out), height 560ms var(--ease-out), opacity var(--dur-fast) var(--ease-out)`
          }}
        >
          <div key={`${step}-${m.pose}`} className={step === SNATCH + 1 && !reduced ? "anim-hop" : undefined} style={{ height: "100%" }}>
            <img
              src={`/assets/sprites/mulyazh_${m.pose}.webp`}
              alt="Мистер Муляж"
              draggable={false}
              className={step === 4 ? "fx-bob" : undefined}
              style={{ display: "block", height: "100%", width: "auto" }}
            />
          </div>
        </div>

        <img src={BUSH_L} alt="" draggable={false} style={{ position: "absolute", left: 0, top: 390, width: 392, height: 204 }} />
        <img src={BUSH_R} alt="" draggable={false} style={{ position: "absolute", left: 903, top: 391, width: 387, height: 202 }} />

        {/* «Муляж выхватывает акты»: one illustrated vignette over the scene */}
        <div
          style={{
            position: "absolute",
            left: SNATCH_BOX.x,
            top: SNATCH_BOX.y,
            width: SNATCH_BOX.w,
            height: SNATCH_BOX.h,
            opacity: snatch ? 1 : 0,
            transform: drift ? `translate3d(${drift}px, 0, 0)` : undefined,
            // transitions (not keyframes) retarget smoothly if the host skips the intro mid-beat
            transition: reduced
              ? `opacity var(--dur-base) var(--ease-out)`
              : `transform ${snatch ? 560 : 460}ms var(--ease-out), opacity ${snatch ? 320 : 260}ms var(--ease-out)`,
            pointerEvents: "none"
          }}
        >
          <div style={{ position: "absolute", left: 40, top: 392, width: 299, height: 36, borderRadius: "50%", background: "rgba(66,84,59,.22)" }} />
          <div style={{ position: "absolute", left: 560, top: 405, width: 262, height: 30, borderRadius: "50%", background: "rgba(66,84,59,.2)" }} />
          <img src={SNATCH_ART} alt="Муляж выхватывает папку с актами у Никиты" draggable={false} style={{ display: "block", width: "100%", height: "100%" }} />
        </div>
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
