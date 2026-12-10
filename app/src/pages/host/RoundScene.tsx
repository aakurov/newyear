import type { GameState, PlayerState, RoundId, RoundStatus } from "../../../shared/types";
import { ROUNDS, joinNames } from "../../../shared/roster";
import { Backdrop, Fit, INK, Panel, TimerChip, Txt, fitSize } from "../../components/ui";
import Figure from "../../components/Figure";
import SkippyBar from "../../components/Skippy";

interface RoundLayout {
  titleW: number;
  titleSize: number;
  subY: number;
  pill: { x: number; y: number; w: number; h: number; size: number; bg: string; border: string; r: number };
  /** Two slots for the trapped colleagues (feet on one line); a lone player stands between them. */
  trapped: { cx: number; bottom: number; h: number }[];
  single: { cx: number; bottom: number; h: number };
  mulyazh: { cx: number; top: number; h: number; pose: "press" | "smug" | "docs" };
  caption: { x: number; y: number; w: number; h: number; border: string };
  skippy: { x: number; y: number; w: number; h: number; size: number };
}

const WIDE = {
  titleW: 795,
  titleSize: 49,
  subY: 114,
  pill: { x: 170, y: 182, w: 547, h: 60, size: 27, bg: "#FFE6D8", border: "#DB9A79", r: 22 },
  trapped: [
    { cx: 345.5, bottom: 542, h: 274 },
    { cx: 555.5, bottom: 542, h: 274 }
  ],
  single: { cx: 450.5, bottom: 542, h: 274 },
  mulyazh: { cx: 1073.5, top: 162, h: 392, pose: "smug" as const },
  caption: { x: 955, y: 550, w: 250, h: 42, border: "#DBAA43" },
  skippy: { x: 87, y: 601, w: 1153, h: 100, size: 24 }
};

const LAYOUT: Record<RoundId, RoundLayout> = {
  1: {
    titleW: 700,
    titleSize: 57,
    subY: 119,
    pill: { x: 195, y: 200, w: 476, h: 55, size: 28, bg: "#FFE8DA", border: "#D59577", r: 23 },
    trapped: [
      { cx: 331, bottom: 533, h: 264 },
      { cx: 548, bottom: 533, h: 280 }
    ],
    single: { cx: 440, bottom: 533, h: 272 },
    mulyazh: { cx: 1079, top: 162, h: 392, pose: "press" },
    caption: { x: 957, y: 551, w: 250, h: 41, border: "#D9A83F" },
    skippy: { x: 94, y: 611, w: 1146, h: 102, size: 25 }
  },
  2: { ...WIDE, mulyazh: { ...WIDE.mulyazh, pose: "smug" } },
  3: { ...WIDE, mulyazh: { ...WIDE.mulyazh, pose: "press" } },
  4: { ...WIDE, mulyazh: { ...WIDE.mulyazh, pose: "docs" } }
};

/** Calendars and bells that tumble where the mockup painted them, plus two that cross the whole sky. */
const FLYERS = [
  { src: "fly-calendar-b", x: 453, y: 98, w: 76, dur: 3400, delay: 0 },
  { src: "fly-bell-b", x: 296, y: 150, w: 80, dur: 2600, delay: 500 },
  { src: "fly-calendar-a", x: 753, y: 105, w: 80, dur: 3100, delay: 1100 },
  { src: "fly-bell-a", x: 851, y: 150, w: 78, dur: 2400, delay: 1600 }
];
const CROSSING = [
  { src: "fly-calendar-a", top: 58, w: 84, dur: 19000, delay: 0 },
  { src: "fly-bell-b", top: 126, w: 78, dur: 23000, delay: 6500 }
];

const REMARKS = [
  { x: 41, y: 322, lines: "Нет скриншотов" },
  { x: 73, y: 410, lines: "Уточнить\nназвание" },
  { x: 646, y: 274, lines: "Забыли\nподпись" },
  { x: 717, y: 333, lines: "Сверить цифры" }
];

const art = (name: string) => `/assets/art/${name}.webp`;

const flyer = (src: string, w: number, key: string) => (
  <img key={key} src={art(src)} alt="" draggable={false} style={{ display: "block", width: w, height: "auto" }} />
);

/** Trap art that lies behind the trapped colleagues (and under every card). */
function TrapBack({ round }: { round: RoundId }) {
  if (round === 1) {
    return (
      <>
        {FLYERS.map((f) => (
          <div key={f.src} className="fx-hover" style={{ position: "absolute", left: f.x, top: f.y, animationDuration: `${f.dur}ms`, animationDelay: `${f.delay}ms` }}>
            {flyer(f.src, f.w, f.src)}
          </div>
        ))}
        {CROSSING.map((f) => (
          <div key={f.src} className="fx-fly" style={{ position: "absolute", left: 0, top: f.top, animationDuration: `${f.dur}ms`, animationDelay: `${f.delay}ms` }}>
            <div className="fx-hover" style={{ animationDuration: "2600ms" }}>
              {flyer(f.src, f.w, f.src)}
            </div>
          </div>
        ))}
      </>
    );
  }
  if (round === 3) {
    return (
      <>
        {/* «ПРОД ОТКЛЮЧЕН» and the two torn-off wires of the rack */}
        <Panel x={45} y={326} w={195} h={74} r={15} bg="#432B3E" border="#EB956A" className="anim-pop">
          <Txt x={5} y={6} w={185} size={22} weight={900} color="#FFE2AF" align="center" lh={26 / 22}>
            {"ПРОД\nОТКЛЮЧЕН"}
          </Txt>
        </Panel>
        <svg viewBox="0 0 96 33" style={{ position: "absolute", left: 55, top: 449, width: 96, height: 33, overflow: "visible" }} aria-hidden="true">
          <path d="M0 17.027C22 -4.973 58 -8.973 88 25.027" fill="none" stroke="#5A9EF8" strokeWidth={8} strokeLinecap="round" />
        </svg>
        <svg viewBox="0 0 96 33" style={{ position: "absolute", left: 62, top: 478, width: 101, height: 33, overflow: "visible" }} aria-hidden="true">
          <path d="M0 17.027C22 -4.973 58 -8.973 88 25.027" fill="none" stroke="#F5938B" strokeWidth={8} strokeLinecap="round" />
        </svg>
        <div style={{ position: "absolute", left: 142, top: 472, width: 25, height: 13, borderRadius: 5, background: "#BFE7FF" }} />
        <div style={{ position: "absolute", left: 152, top: 502, width: 25, height: 13, borderRadius: 5, background: "#FFD5AC" }} />
        {/* a spark jumping between the loose ends */}
        <div className="anim-blink" style={{ position: "absolute", left: 164, top: 466, width: 14, height: 14, borderRadius: "50%", background: "#FFF3B0", boxShadow: "0 0 18px 6px rgba(255,230,120,.75)" }} />
        <Fit src={art("trap-server")} x={149} y={486} w={572} h={109} />
      </>
    );
  }
  if (round === 4) return <Fit src={art("trap-archive")} x={39} y={381} w={805} h={184} />;
  return null;
}

/** Trap art that lies in front of the trapped colleagues: the pile they sank into, the cage, the tray. */
function TrapFront({ round }: { round: RoundId }) {
  if (round === 1) return <Fit src={art("trap-calendar")} x={50} y={360} w={822} h={214} />;
  if (round === 2) return <Fit src={art("trap-cage")} x={170} y={295} w={515} h={298} />;
  if (round === 4) {
    return (
      <>
        {REMARKS.map((n) => (
          <div key={n.x} className="fx-hover" style={{ position: "absolute", left: n.x, top: n.y, animationDuration: `${3000 + n.x % 900}ms`, animationDelay: `${n.x % 700}ms` }}>
            <Panel x={0} y={0} w={145} h={60} r={9} bg="#FFF2D4" border="#AD8454">
              <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center", fontSize: 16, fontWeight: 800, lineHeight: "19px", color: INK.scene, whiteSpace: "pre-line", padding: "0 6px" }}>
                {n.lines}
              </div>
            </Panel>
          </div>
        ))}
        <Panel x={667} y={491} w={209} h={46} r={12} bg="#EEE5D7" border="#B79A6A">
          <Txt x={10} y={9} w={189} size={19} color="#8B4340" align="center">
            К заказчику
          </Txt>
        </Panel>
      </>
    );
  }
  return null;
}

/** Who is how far: one small portrait per active player, green once the task is closed. */
function TeamChips({ players, x, y }: { players: { p: PlayerState; status: RoundStatus; trapped: boolean }[]; x: number; y: number }) {
  return (
    <>
      {players.map(({ p, status, trapped }, i) => {
        const settled = status !== "playing";
        const warm = settled ? status === "failed" : trapped;
        const bg = status === "done" ? "#C5E9A9" : warm ? "#FFE8DA" : "#FFFCF0";
        const ring = status === "done" ? "#4C865F" : warm ? "#D59577" : "#C7D4CD";
        return (
          <div
            key={p.playerId}
            className={status === "done" ? "anim-pop" : undefined}
            title={p.shortName}
            style={{
              position: "absolute",
              left: x + 26 * i,
              top: y,
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: bg,
              border: `1.5px solid ${ring}`,
              display: "grid",
              placeItems: "center",
              boxSizing: "border-box"
            }}
          >
            <img src={p.portraitUrl} alt="" draggable={false} style={{ width: 19, height: 19, objectFit: "contain" }} />
          </div>
        );
      })}
    </>
  );
}

/**
 * The common frame of the four round scenes: title card, timer, trap pill, the trapped colleagues,
 * the trap illustration, Mr. Mulyazh and Skippy's line. Every number is a mockup coordinate.
 */
export default function RoundScene({ state }: { state: GameState }) {
  const round = state.currentRound ?? 1;
  const L = LAYOUT[round];
  const meta = state.roundMeta ?? ROUNDS[round];
  const trapped = state.trappedIds.map((id) => state.players.find((p) => p.playerId === id)).filter((p): p is PlayerState => Boolean(p));
  const slots = trapped.length >= 2 ? L.trapped : [L.single];
  const active = state.players.filter((p) => state.playerStatuses[p.playerId]);
  const doneCount = active.filter((p) => state.playerStatuses[p.playerId] === "done").length;
  const freed = trapped.length > 0 && trapped.every((p) => state.playerStatuses[p.playerId] === "done");
  const mid = doneCount > 0 || state.timerLeft <= meta.durationSec / 2;
  const narrow = round === 1;
  const pillText = freed ? `${joinNames(trapped)} на свободе` : `В ловушке  ·  ${joinNames(trapped)}`;

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <div className={state.paused ? "is-paused" : undefined} style={{ position: "absolute", inset: 0 }}>
      <Backdrop name={`r${round}`} />
      <TrapBack round={round} />

      {/* title card */}
      <Panel x={42} y={31} w={L.titleW} h={128} r={30} border="#E7C978" className="anim-pop">
        <Txt x={27} y={20} w={L.titleW - 54} size={L.titleSize} color={INK.tv}>
          {meta.title}
        </Txt>
        <Txt x={30} y={L.subY - 31} size={22} weight={700} color={INK.sub}>
          {`Раунд ${round} из 4  ·  Все играют на телефонах`}
        </Txt>
      </Panel>
      <TimerChip left={state.timerLeft} total={state.timerTotal} paused={state.paused} />

      {/* the trapped colleagues panic until their own task is closed */}
      {slots.map((slot, i) => {
        const p = trapped[i];
        if (!p) return null;
        const out = state.playerStatuses[p.playerId] === "done";
          return (
            <Figure
              key={`${p.playerId}-${out ? "out" : "in"}`}
              id={p.characterId}
              pose={out ? "victory" : "panic"}
              live={!state.paused}
              cx={slot.cx}
              bottom={720 - slot.bottom}
              h={slot.h}
              className="anim-pop"
              alt={p.shortName}
            />
          );
        })}
      <TrapFront round={round} />

      {/* who is in the trap — drawn over the colleagues, so a victory jump never covers the pill */}
      <Panel x={L.pill.x} y={L.pill.y} w={L.pill.w} h={L.pill.h} r={L.pill.r} bg={freed ? "#DDF0E3" : L.pill.bg} border={freed ? "#7ABF94" : L.pill.border} className="anim-rise" style={{ zIndex: 6 }}>
        <div
          key={freed ? "free" : "trap"}
          className="anim-rise"
          style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: fitSize(pillText, L.pill.size, L.pill.w - 28, 16), fontWeight: 800, lineHeight: 1.2, color: freed ? "#245A3D" : "#8B453F", whiteSpace: "nowrap" }}
        >
          {pillText}
        </div>
      </Panel>

      {/* how far the whole team is: everyone plays, the round ends when the last task is closed */}
      {active.length > 0 && (
        <>
          <Panel x={narrow ? 689 : 731} y={L.pill.y} w={narrow ? 226 : 200} h={L.pill.h} r={L.pill.r} bg="#DDF0E3" border="#7ABF94" className="anim-rise" style={{ animationDelay: "80ms", zIndex: 6 }}>
            <div key={doneCount} className="anim-rise" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: narrow ? 24 : 23, fontWeight: 800, color: "#245A3D", whiteSpace: "nowrap" }}>
              {doneCount >= active.length ? "Все справились!" : `Готовы ${doneCount} из ${active.length}`}
            </div>
          </Panel>
          <TeamChips
            x={narrow ? 700 : 742}
            y={L.pill.y + L.pill.h + 8}
            players={active.map((p) => ({ p, status: state.playerStatuses[p.playerId], trapped: state.trappedIds.includes(p.playerId) }))}
          />
        </>
      )}

      {/* the villain and his name plate */}
      {round === 4 ? <Fit src="/assets/chase/mulyazh-run.webp" x={891} y={181} w={344} h={359} /> : <Figure id="mulyazh" pose={L.mulyazh.pose} live={!state.paused} cx={L.mulyazh.cx} top={L.mulyazh.top} h={L.mulyazh.h} className="anim-pop" alt="Мистер Муляж" />}
      <Panel x={L.caption.x} y={L.caption.y} w={L.caption.w} h={L.caption.h} r={16} bg="#FFD76C" border={L.caption.border} className="anim-rise">
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 22, fontWeight: 800, color: INK.tv }}>Мистер Муляж</div>
      </Panel>

      <SkippyBar text={mid ? meta.skippyMid : meta.skippyStart} x={L.skippy.x} y={L.skippy.y} w={L.skippy.w} h={L.skippy.h} size={L.skippy.size} />
      </div>

      {state.paused && (
        <div className="anim-pop" style={{ position: "absolute", inset: 0, background: "rgba(30,54,80,.28)", zIndex: 70, display: "grid", placeItems: "center" }}>
          <div style={{ background: "#FFFCF0", border: "1.5px solid #E7C978", borderRadius: 30, padding: "22px 56px 24px", textAlign: "center", boxShadow: "0 18px 40px rgba(30,54,80,.22)" }}>
            <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.1, color: INK.tv }}>ПАУЗА</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: INK.sub, marginTop: 4 }}>Ведущий остановил таймер</div>
          </div>
        </div>
      )}
    </div>
  );
}
