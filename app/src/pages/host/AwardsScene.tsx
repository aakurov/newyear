import type { CSSProperties } from "react";
import type { GameState } from "../../../shared/types";
import { Backdrop, BOARD_FONT, Btn, INK, Panel, Portrait, Txt, group } from "../../components/ui";
import { placeLabel } from "../../../shared/roster";

const SURVIVORS: CSSProperties = { background: "#FEFFF3", border: "1.5px solid #D9E3CB" };
const MEDALS: { bg: string; border: string; text: string; rowBg: string; rowBorder: string }[] = [
  { bg: "linear-gradient(145deg, #FFE680, #E8A61C)", border: "#B97D0C", text: "#5A3800", rowBg: "#FFFCE8", rowBorder: "#E6C768" },
  { bg: "linear-gradient(145deg, #F2F6FA, #B4C3D1)", border: "#7C8E9E", text: "#263847", rowBg: "#F7FAFC", rowBorder: "#C5D2DD" },
  { bg: "linear-gradient(145deg, #F5C396, #C97D42)", border: "#8F5222", text: "#4F2808", rowBg: "#FDF7F0", rowBorder: "#DFB895" }
];

function MedalBadge({ place, size }: { place: number; size: number }) {
  const m = MEDALS[place - 1];
  if (!m) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: "#E6EFE0",
          border: "1.5px solid #C6D6BC",
          color: "#4B6756",
          fontSize: Math.round(size * 0.48),
          fontWeight: 800,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0
        }}
      >
        {place}
      </div>
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: m.bg,
        border: `2px solid ${m.border}`,
        boxShadow: "0 2px 5px rgba(30, 54, 80, 0.16), inset 0 1px 0 rgba(255,255,255,0.65)",
        color: m.text,
        fontSize: Math.round(size * 0.52),
        fontWeight: 900,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0
      }}
      title={placeLabel(place)}
    >
      {place}
    </div>
  );
}

/** «Доска почета»: survivors on the left, nominations on the right, and the team's total. */
export default function AwardsScene({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  const f = state.finale;
  const survivors = [...(f?.survivors ?? [])].sort(
    (a, b) => b.score - a.score || a.stats.totalSec - b.stats.totalSec || a.shortName.localeCompare(b.shortName, "ru")
  );
  const awards = f?.awards ?? [];
  const n = Math.max(1, survivors.length);
  // Four rows fit as drawn in the mockup; a bigger team gets slimmer rows in the same column.
  const top = n > 4 ? 62 : 74;
  const step = Math.min(91, (456 - top - 12) / n);
  const rowH = step - (step >= 80 ? 15 : 7);
  const pad = Math.min(54, rowH - 9);
  const avatar = Math.min(46, pad - 8);
  const medalSize = Math.min(34, Math.max(24, Math.round(rowH * 0.48)));
  const titleSize = rowH >= 70 ? 24 : rowH >= 50 ? 20 : 17;

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="r4" />
      <Panel x={44} y={43} w={1192} h={636} r={35} bg="#FFFBED" border="#DBBA7B" bw={2} className="anim-pop">
        <div className="anim-rise" style={{ position: "absolute", left: 40, top: 25, fontSize: 61, fontWeight: 800, lineHeight: "73px", color: INK.board, fontFamily: BOARD_FONT }}>
          Доска почета
        </div>
        <div className="anim-rise" style={{ position: "absolute", right: 300, top: 37, animationDelay: "120ms" }}>
          <div style={{ padding: "9px 22px", borderRadius: 999, background: "#FFF6E0", border: "1.5px solid #E3CCA0", fontSize: 21, fontWeight: 800, color: INK.board, whiteSpace: "nowrap" }}>
            {group(f?.teamScore ?? 0)} очков на команду
          </div>
        </div>
        <Btn x={918} y={33} w={234} h={52} r={16} bg="#FFD568" border="#E7B755" bw={1} size={18} onClick={onRestart} className="anim-pop" style={{ animationDelay: "200ms" }} title="Рестарт с командой (R)">
          Сыграть еще раз
        </Btn>

        {/* survivors */}
        <Panel x={35} y={134} w={405} h={456} r={26} bg="#F2F7E7" border="#D0D9BA" className="anim-rise" style={{ animationDelay: "60ms" }}>
          <Txt x={26} y={18} size={29} color="#21583C">
            Победители
          </Txt>
          {survivors.map((p, i) => {
            const m = MEDALS[i];
            const rowStyle: CSSProperties = m
              ? { background: m.rowBg, border: `1.5px solid ${m.rowBorder}` }
              : SURVIVORS;
            // The score keeps its room at the right; a long name («Ирина Юрьевна») steps down a size
            // instead of running into it.
            const nameLeft = 10 + medalSize + 8 + pad + 12;
            const scoreRoom = Math.max(44, group(p.score).length * (titleSize - 3) * 0.6);
            const nameSize = Math.max(15, Math.min(titleSize, Math.floor((356 - nameLeft - 14 - scoreRoom - 8) / (p.shortName.length * 0.62))));
            return (
              <div key={p.playerId} className="anim-pop" style={{ position: "absolute", left: 24, top: top + step * i, width: 356, height: rowH, borderRadius: 15, animationDelay: `${200 + 70 * i}ms`, ...rowStyle }}>
                <div style={{ position: "absolute", left: 10, top: 0, height: "100%", display: "flex", alignItems: "center" }}>
                  <MedalBadge place={i + 1} size={medalSize} />
                </div>
                <Portrait id={p.characterId} x={10 + medalSize + 8} y={(rowH - pad) / 2} size={avatar} pad="#DFEEE9" padSize={pad} style={{ borderRadius: Math.min(20, pad / 2) }} />
                <div style={{ position: "absolute", left: nameLeft, right: 14 + scoreRoom + 8, top: 0, height: "100%", display: "flex", alignItems: "center", overflow: "hidden", fontSize: nameSize, fontWeight: 800, color: "#253C51", whiteSpace: "nowrap" }}>{p.shortName}</div>
                <div style={{ position: "absolute", right: 14, top: 0, height: "100%", display: "flex", alignItems: "center", fontSize: titleSize - 3, fontWeight: 800, color: "#266548", fontVariantNumeric: "tabular-nums" }}>{group(p.score)}</div>
              </div>
            );
          })}
          {survivors.length === 0 && (
            <Txt x={26} y={96} w={353} size={20} weight={700} color={INK.sub}>
              В этот раз никто не дошел до актов.
            </Txt>
          )}
        </Panel>

        {/* nominations */}
        <Panel x={464} y={134} w={690} h={456} r={26} bg="#FFF6E0" border="#E3CCA0" className="anim-rise" style={{ animationDelay: "140ms" }}>
          <Txt x={30} y={18} size={29} color={INK.board}>
            Номинации
          </Txt>
          <Txt x={30} y={51} size={15} weight={700} color={INK.sub}>
            По одной награде на игрока
          </Txt>
          {awards.map((a, i) => (
            <div key={a.title} className="anim-pop" style={{ position: "absolute", left: 26, top: 74 + 91 * i, width: 636, height: 76, borderRadius: 15, background: "#FFFCED", border: "1.5px solid #EBDAB2", animationDelay: `${260 + 110 * i}ms` }}>
              {a.winnerCharacterId ? (
                <Portrait id={a.winnerCharacterId} x={10} y={9} size={50} pad="#DFEEE9" padSize={58} style={{ borderRadius: 22 }} />
              ) : (
                <Panel x={10} y={9} w={58} h={58} r={22} bg="#DFEEE9" />
              )}
              <Txt x={84} y={7} size={22} color="#253C51">
                {a.title}
              </Txt>
              <Txt x={85} y={33} size={17} weight={700} color="#5C604F">
                {a.winnerName}
              </Txt>
              <Txt x={85} y={54} w={534} size={15} weight={700} color={INK.sub}>
                {a.criterion}
              </Txt>
            </div>
          ))}
          {awards.length === 0 && (
            <Txt x={30} y={96} w={620} size={20} weight={700} color={INK.sub}>
              Номинаций пока нет — сыграйте раунд.
            </Txt>
          )}
        </Panel>
      </Panel>
    </div>
  );
}
