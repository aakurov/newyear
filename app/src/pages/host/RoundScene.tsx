import { Fragment, type CSSProperties, type ReactNode } from "react";
import { CAPTCHA_TILES, ROUNDS } from "../../../shared/roster";
import type { GameState, PlayerState, RoundId } from "../../../shared/types";
import { hasAnim, hasBg } from "../../../shared/artManifest";
import { STAGE_H } from "../../components/Stage";
import { Backdrop } from "../../components/Fx";
import { Portrait } from "../../components/Portrait";
import { NamePill, Sprite, liveClass } from "../../components/Sprite";
import { Dialogue, Bubble } from "../../components/Dialogue";
import { LOBBY_BG } from "./LobbyScene";

const TRAP_X = [340, 560];
/** Ground line for everyone standing in this scene (stage px from the top). */
const FEET_Y = 770;
const TRAP_H = 450;
const DECIDER = { x: 1650, h: 480 };
/** Same line, measured from the bottom edge the way `Sprite` positions its feet. */
const GROUND = STAGE_H - FEET_Y;
/** Name tags sit just under the feet and stop right above the dialogue bar. */
const NAME_TOP = FEET_Y + 12;

const INVITES = [
  { title: "📞 Срочный дейлик в 18:59", sub: "Повестка: обсудить, нужен ли созвон", left: 96, top: 232, delay: "0s" },
  { title: "🔥 Быстрый вопрос (на 2 часа)", sub: "Организатор: Мистер Муляж", left: 470, top: 206, delay: "-1.3s" },
  { title: "📅 Созвон о том, нужен ли созвон", sub: "Повестка: созвон", left: 120, top: 556, delay: "-2.1s" },
  { title: "🔁 Вечный синк без повестки", sub: "Повторяется: всегда", left: 520, top: 540, delay: "-0.7s" }
];

export function roundBg(round: number): string | null {
  if (hasBg(`r${round}.jpg`)) return `/assets/bg/r${round}.jpg`;
  return hasBg("lobby.jpg") ? LOBBY_BG : null;
}

function Plate({ children, color = "#FFFBF2", textColor = "#1E2430", left, top }: { children: ReactNode; color?: string; textColor?: string; left: number; top: number }) {
  return (
    <div style={{ position: "absolute", left, top, zIndex: 14 }}>
      <div style={{ background: color, color: textColor, border: "3.5px solid var(--ink)", borderRadius: 999, padding: "5px 24px", fontSize: 22, fontWeight: 1000, boxShadow: "0 4px 0 var(--ink)", whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );
}

function TrapProps({ round }: { round: RoundId }) {
  if (round === 1) {
    return (
      <>
        {INVITES.map((inv) => (
          <div key={inv.title} className="anim-bob" style={{ position: "absolute", left: inv.left, top: inv.top, zIndex: 13, animationDelay: inv.delay, animationDuration: "3.4s" }}>
            <div className="comic-card" style={{ width: 250, padding: "10px 12px", borderRadius: 16, boxShadow: "0 4px 0 var(--ink)", background: "#fff" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 1000, lineHeight: 1.15 }}>{inv.title}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#64748B", marginTop: 3 }}>{inv.sub}</div>
                </div>
                <div style={{ width: 32, height: 32, flex: "none", borderRadius: 8, background: "#CBD5E1", border: "2.5px solid var(--ink)", display: "grid", placeItems: "center", fontWeight: 1000, fontSize: 18 }}>×</div>
              </div>
            </div>
          </div>
        ))}
      </>
    );
  }
  if (round === 2) {
    return (
      <>
        <div
          style={{
            position: "absolute",
            left: 176,
            top: 300,
            width: 552,
            height: 486,
            zIndex: 15,
            borderRadius: 26,
            border: "9px solid var(--ink)",
            background: "repeating-linear-gradient(90deg, rgba(30,36,48,0) 0 50px, rgba(30,36,48,0.82) 50px 60px)",
            boxShadow: "0 8px 0 var(--ink)"
          }}
        />
        <div className="anim-urgent" style={{ position: "absolute", left: 262, top: 262, zIndex: 16, background: "#FDE047", border: "3.5px solid var(--ink)", borderRadius: 10, padding: "4px 18px", fontSize: 20, fontWeight: 1000, boxShadow: "0 4px 0 var(--ink)" }}>
          🤖 ПОДОЗРИТЕЛЬНАЯ АКТИВНОСТЬ
        </div>
      </>
    );
  }
  if (round === 3) {
    return (
      <div className="comic-card" style={{ position: "absolute", left: 214, top: 236, width: 470, padding: "10px 18px 14px", zIndex: 13, background: "#1E2430", color: "#fff", textAlign: "center" }}>
        <div className="anim-urgent" style={{ fontSize: 26, fontWeight: 1000, color: "#FCA5A5" }}>⚠ DROP DATABASE</div>
      </div>
    );
  }
  return (
    <>
      {/* Dropped behind the trapped figures; each label sits clear of the stands (left and right of the group). */}
      {[
        { left: 30, top: 372, rot: -9, label: "Приложение №88" },
        { left: 52, top: 512, rot: 7, label: "ТОМ 47" },
        { left: 640, top: 540, rot: 6, label: "ред. 12.4" }
      ].map((p) => (
        <div key={p.label} className="anim-bob" style={{ position: "absolute", left: p.left, top: p.top, zIndex: 3, transform: `rotate(${p.rot}deg)` }}>
          <div className="comic-card" style={{ width: 200, height: 270, borderRadius: 12, background: "#fff", transform: "rotate(0deg)", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 18, gap: 10 }}>
            <div style={{ fontSize: 26, fontWeight: 1000 }}>{p.label}</div>
            {[92, 76, 104, 60, 88, 70].map((w, i) => (
              <div key={i} style={{ width: w, height: 8, borderRadius: 4, background: "#CBD5E1" }} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function Telemetry({ round, lp }: { round: RoundId; lp: GameState["liveProgress"] }) {
  const box: CSSProperties = { background: "#fff", border: "3px solid var(--ink)", borderRadius: 18, padding: "12px 16px" };

  if (round === 1) {
    return (
      <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ fontSize: 21, fontWeight: 1000 }}>📅 Поймано убегающих синих [×]</div>
        <div style={{ display: "flex", gap: 18 }}>
          {[0, 1, 2].map((i) => {
            const hit = i < lp.r1Clicks;
            return (
              <div key={i} className={hit ? "anim-pop-back" : undefined} style={{ width: 104, height: 104, borderRadius: 22, border: "5px solid var(--ink)", background: hit ? "#2563EB" : "#EFF6FF", color: hit ? "#fff" : "#CBD5E1", display: "grid", placeItems: "center", fontSize: 66, fontWeight: 1000, lineHeight: 1, boxShadow: hit ? "0 5px 0 var(--ink)" : "none" }}>
                ×
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 17, fontWeight: 800, color: "#64748B" }}>Фейковых серых крестиков нажато: {lp.r1Fakes}</div>
      </div>
    );
  }

  if (round === 2) {
    return (
      <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div style={{ fontSize: 21, fontWeight: 1000 }}>🤖 Капча ФГИС ТП — что выбрал Решала</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 92px)", gap: 8 }}>
          {CAPTCHA_TILES.map((t) => {
            const on = lp.r2Selected.includes(t.id);
            return (
              <div key={t.id} className={on ? "anim-pop-back" : undefined} style={{ height: 86, borderRadius: 14, border: `3.5px solid ${on ? "#EA580C" : "#1E2430"}`, background: on ? "#FEF08A" : "#FFFBF2", display: "grid", placeItems: "center", fontSize: 34, boxShadow: on ? "0 3px 0 var(--ink)" : "none" }}>
                {t.emoji}
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 17, fontWeight: 800, color: "#64748B" }}>
          Выбрано: {lp.r2Selected.length === 0 ? "—" : lp.r2Selected.map((id) => CAPTCHA_TILES.find((t) => t.id === id)?.label).join(" + ")}
        </div>
      </div>
    );
  }

  if (round === 3) {
    const hot = lp.r3Value === 13;
    return (
      <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ fontSize: 21, fontWeight: 1000 }}>⚙ Уровень стабильности сервера • цель 13</div>
        <div className={hot ? "anim-urgent" : undefined} style={{ width: 300, padding: "6px 0 10px", borderRadius: 18, background: "#1E2430", color: hot ? "#4ADE80" : "#FDE047", textAlign: "center", fontSize: 120, fontWeight: 1000, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {lp.r3Value}
        </div>
        <div style={{ fontSize: 17, fontWeight: 800, color: "#64748B" }}>Нажатий: {lp.r3Taps} • Сбросов ×2: {lp.r3Resets}</div>
      </div>
    );
  }

  return (
    <div style={{ ...box, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <div style={{ fontSize: 21, fontWeight: 1000 }}>📜 Прогресс чтения Регламента ИБ</div>
      <div style={{ width: 440, height: 44, background: "#E2E8F0", border: "4px solid var(--ink)", borderRadius: 999, overflow: "hidden" }}>
        <div style={{ width: `${lp.r4ScrollPct}%`, height: "100%", background: "linear-gradient(90deg, #F59E0B, #22C55E)", transition: "width 120ms linear" }} />
      </div>
      <div style={{ fontSize: 44, fontWeight: 1000, lineHeight: 1 }}>{lp.r4ScrollPct}%</div>
      <div style={{ fontSize: 17, fontWeight: 800, color: "#DC2626" }}>Задето сносок «Приложение №88»: {lp.r4Traps}</div>
    </div>
  );
}

interface RoundProps {
  state: GameState;
}

/** One IT round: trapped colleagues (live panic sprites), the decider, live telemetry and Nikita's prompts. */
export default function RoundScene({ state }: RoundProps) {
  const round = (state.currentRound ?? 1) as RoundId;
  const meta = ROUNDS[round];
  const decider = state.players.find((p) => p.playerId === state.deciderId);
  const p1 = state.players.find((p) => p.playerId === state.target1Id);
  const p2 = state.players.find((p) => p.playerId === state.target2Id);
  const nikita = state.players.find((p) => p.characterId === "nikita");
  const nikitaOnRemote = Boolean(nikita && !nikita.alive);
  const trapped = p2 && p2.playerId !== p1?.playerId ? [p1, p2] : [p1];
  const low = state.timerLeft <= 5;
  const deciderLost = Boolean(decider && !decider.isBot && !decider.connected);

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Backdrop src={roundBg(round)} />
      {/* legibility gradient behind the dialogue strip */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 300, background: "linear-gradient(180deg, rgba(20,25,35,0) 0%, rgba(20,25,35,0.42) 100%)" }} />

      {/* Top bar — starts right of the host's remote control, which sits unscaled over the top-left corner */}
      <div className="comic-card anim-pop" style={{ position: "absolute", left: 268, top: 30, padding: "10px 28px", display: "flex", alignItems: "center", gap: 22, zIndex: 14 }}>
        <span style={{ fontSize: 30, fontWeight: 1000, lineHeight: 1.1 }}>
          Раунд {round}/4 • {meta.title}
        </span>
        <span style={{ display: "flex", gap: 10 }}>
          {[1, 2, 3, 4].map((d) => (
            <span key={d} style={{ width: 24, height: 24, borderRadius: "50%", border: "3.5px solid var(--ink)", background: d < round ? "#22C55E" : d === round ? "#F59E0B" : "#CBD5E1" }} />
          ))}
        </span>
      </div>
      <div className={`comic-card anim-pop ${low && !state.paused ? "anim-urgent" : ""}`} style={{ position: "absolute", right: 60, top: 22, padding: "6px 30px 10px", background: state.paused ? "#CBD5E1" : low ? "#FCA5A5" : "#FCD34D", fontSize: 60, fontWeight: 1000, lineHeight: 1.05, fontVariantNumeric: "tabular-nums", minWidth: 214, textAlign: "center", zIndex: 14 }}>
        {state.paused ? "ПАУЗА" : `⏱ 0:${String(state.timerLeft).padStart(2, "0")}`}
      </div>

      {/* Trapped colleagues — positioned straight on the stage: an animated wrapper would
          become their containing block and drag them off the ground line. */}
      <Plate color="#FCA5A5" left={60} top={150}>🚨 В ЛОВУШКЕ МУЛЯЖА</Plate>
      <TrapProps round={round} />
      {trapped.map((p, i) =>
        p ? (
          <Fragment key={p.playerId}>
            <Sprite id={p.characterId} pose="panic" height={TRAP_H} alt={p.shortName} x={TRAP_X[i]} bottom={GROUND} className={liveClass(p.characterId, "panic", "anim-shake")} delay={i * 230} style={{ zIndex: 5 }} />
            <div style={{ position: "absolute", left: TRAP_X[i] - 110, top: NAME_TOP, width: 220, textAlign: "center", zIndex: 16 }}>
              <NamePill>{p.shortName}</NamePill>
            </div>
          </Fragment>
        ) : null
      )}

      {/* Decider */}
      <Plate color="#FEF08A" left={1390} top={150}>⚡ РЕШАЛА РАУНДА</Plate>
      {decider && (
        <>
          <Sprite id={decider.characterId} pose="solve" height={DECIDER.h} alt={decider.shortName} x={DECIDER.x} bottom={GROUND} className="anim-pop" />
          <div style={{ position: "absolute", left: DECIDER.x - 120, top: NAME_TOP, width: 240, textAlign: "center", zIndex: 16 }}>
            <NamePill color="#FEF08A">{decider.shortName}</NamePill>
          </div>
          {/* Thought bubble over the decider's head, clear of the plate and the timer */}
          <div style={{ position: "absolute", left: DECIDER.x - 250, top: 204, width: 500, display: "flex", justifyContent: "center", zIndex: 16, pointerEvents: "none" }}>
            <Bubble tailAt="bottom" tone={deciderLost ? "#FCA5A5" : "#FFFBF2"} style={{ fontSize: 22, padding: "10px 22px" }}>
              {deciderLost ? "Решала не на связи… 😱" : "Смотри в телефон! 📱"}
            </Bubble>
          </div>
        </>
      )}

      {/* Mulyazh taunt + live telemetry from the decider's phone */}
      <div className="comic-card anim-pop" style={{ position: "absolute", left: 730, top: 140, width: 560, padding: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, zIndex: 13 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, alignSelf: "stretch" }}>
          <Portrait id="mulyazh" size={66} accent="#7C3AED" />
          <div style={{ fontSize: 20, fontWeight: 900, lineHeight: 1.25, color: "#6D28D9" }}>«{meta.mulyazhTaunt}»</div>
        </div>
        <Telemetry round={round} lp={state.liveProgress} />
      </div>

      {/* Dora-style prompt */}
      <div style={{ position: "absolute", left: 120, top: 822, width: 1680, zIndex: 14 }}>
        <Dialogue speakerId="nikita" nameTag={nikitaOnRemote ? "НИКИТА ВЕЩАЕТ С УДАЛЁНКИ 👻" : "НИКИТА {ГОСТ ОН}"} remote={nikitaOnRemote} tagColor="#2563EB" text={meta.hostPrompt} />
      </div>
    </div>
  );
}

export function aliveLine(players: PlayerState[]): string {
  return `Живых героев: ${players.filter((p) => p.alive).length} из ${players.length}`;
}

export const hasVortex = hasAnim("vortex", "spin");
