import type { CSSProperties } from "react";
import type { GameState } from "../../../shared/types";
import { Backdrop, BOARD_FONT, Btn, INK, Panel, Portrait, Txt, group } from "../../components/ui";

const SURVIVORS: CSSProperties = { background: "#FEFFF3", border: "1.5px solid #D9E3CB" };

/** «Доска почёта»: survivors on the left, nominations on the right, and the team's total. */
export default function AwardsScene({ state, onRestart }: { state: GameState; onRestart: () => void }) {
  const f = state.finale;
  const survivors = f?.survivors ?? [];
  const awards = f?.awards ?? [];
  const n = Math.max(1, survivors.length);
  // Four rows fit as drawn in the mockup; a bigger team gets slimmer rows in the same column.
  const top = n > 4 ? 62 : 74;
  const step = Math.min(91, (456 - top - 12) / n);
  const rowH = step - (step >= 80 ? 15 : 7);
  const pad = Math.min(58, rowH - 9);
  const avatar = Math.min(50, pad - 8);
  const titleSize = rowH >= 70 ? 25 : rowH >= 50 ? 21 : 17;

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name="r4" />
      <Panel x={44} y={43} w={1192} h={636} r={35} bg="#FFFBED" border="#DBBA7B" bw={2} className="anim-pop">
        <div className="anim-rise" style={{ position: "absolute", left: 40, top: 25, fontSize: 61, fontWeight: 800, lineHeight: "73px", color: INK.board, fontFamily: BOARD_FONT }}>
          Доска почёта
        </div>
        <div className="anim-rise" style={{ position: "absolute", right: 300, top: 37, animationDelay: "120ms" }}>
          <div style={{ padding: "9px 22px", borderRadius: 999, background: "#FFF6E0", border: "1.5px solid #E3CCA0", fontSize: 21, fontWeight: 800, color: INK.board, whiteSpace: "nowrap" }}>
            {group(f?.teamScore ?? 0)} очков на команду
          </div>
        </div>
        <Btn x={918} y={33} w={234} h={52} r={16} bg="#FFD568" border="#E7B755" bw={1} size={18} onClick={onRestart} className="anim-pop" style={{ animationDelay: "200ms" }} title="Рестарт с командой (R)">
          Сыграть ещё раз
        </Btn>

        {/* survivors */}
        <Panel x={35} y={134} w={405} h={456} r={26} bg="#F2F7E7" border="#D0D9BA" className="anim-rise" style={{ animationDelay: "60ms" }}>
          <Txt x={26} y={18} size={29} color="#21583C">
            Выжившие
          </Txt>
          {survivors.map((p, i) => (
            <div key={p.playerId} className="anim-pop" style={{ position: "absolute", left: 24, top: top + step * i, width: 356, height: rowH, borderRadius: 15, animationDelay: `${200 + 70 * i}ms`, ...SURVIVORS }}>
              <Portrait id={p.characterId} x={9} y={(rowH - pad) / 2} size={avatar} pad="#DFEEE9" padSize={pad} style={{ borderRadius: Math.min(22, pad / 2) }} />
              <div style={{ position: "absolute", left: 82, top: 0, height: "100%", display: "flex", alignItems: "center", fontSize: titleSize, fontWeight: 800, color: "#253C51", whiteSpace: "nowrap" }}>{p.shortName}</div>
              <div style={{ position: "absolute", right: 14, top: 0, height: "100%", display: "flex", alignItems: "center", fontSize: titleSize - 3, fontWeight: 800, color: "#266548", fontVariantNumeric: "tabular-nums" }}>{group(p.score)}</div>
            </div>
          ))}
          {survivors.length === 0 && (
            <Txt x={26} y={96} w={353} size={20} weight={700} color={INK.sub}>
              В этот раз никто не дошёл до актов.
            </Txt>
          )}
        </Panel>

        {/* nominations */}
        <Panel x={464} y={134} w={690} h={456} r={26} bg="#FFF6E0" border="#E3CCA0" className="anim-rise" style={{ animationDelay: "140ms" }}>
          <Txt x={30} y={18} size={29} color={INK.board}>
            Номинации
          </Txt>
          {awards.map((a, i) => (
            <div key={a.title} className="anim-pop" style={{ position: "absolute", left: 26, top: 74 + 91 * i, width: 636, height: 76, borderRadius: 15, background: "#FFFCED", border: "1.5px solid #EBDAB2", animationDelay: `${260 + 110 * i}ms` }}>
              {a.winnerCharacterId ? (
                <Portrait id={a.winnerCharacterId} x={10} y={9} size={50} pad="#DFEEE9" padSize={58} style={{ borderRadius: 22 }} />
              ) : (
                <Panel x={10} y={9} w={58} h={58} r={22} bg="#DFEEE9" />
              )}
              <Txt x={84} y={9} size={25} color="#253C51">
                {a.title}
              </Txt>
              <Txt x={85} y={43} size={18} weight={700} color="#5C604F">
                {a.winnerName}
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
