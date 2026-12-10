import type { GameState, PlayerState, RoundRow } from "../../../shared/types";
import { formatSec } from "../../../shared/roster";
import { Backdrop, Btn, Fit, INK, Panel, Portrait, Txt } from "../../components/ui";
import Figure from "../../components/Figure";

const ROW_Y = 166;
const ROW_STEP = 55;
const TIME_RIGHT = 607;
const POINTS_RIGHT = 786;

function Row({ row, k, player }: { row: RoundRow; k: number; player: PlayerState | undefined }) {
  const y = ROW_Y + ROW_STEP * k;
  const done = row.timeSec !== null;
  return (
    <>
      {row.place === 1 && <Panel x={25} y={y} w={774} h={51} r={14} bg="#FFF0B9" />}
      <Txt x={37} y={y + 10} w={41} size={20} color={INK.sub} align="center">
        {k + 1}
      </Txt>
      {player ? (
        <Portrait id={player.characterId} x={90} y={y + 6} size={32} pad="#DFF2FC" padSize={36} />
      ) : (
        <Panel x={90} y={y + 6} w={36} h={36} r={18} bg="#DFF2FC" />
      )}
      <Txt x={138} y={y + 9} size={23} weight={700}>
        {player?.shortName ?? "Коллега"}
      </Txt>
      {row.eliminated && (
        <div
          className="anim-pop"
          style={{ position: "absolute", left: Math.max(312, 138 + (player?.shortName.length ?? 7) * 14.6 + 10), top: y + 13, padding: "1px 10px", borderRadius: 999, background: "#FFE8DA", border: "1.5px solid #D59577", fontSize: 14, fontWeight: 800, color: "#8B453F", whiteSpace: "nowrap" }}
        >
          выбывает
        </div>
      )}
      <Txt x={TIME_RIGHT - 220} y={y + 11} w={220} size={20} weight={700} color={done ? INK.sub : INK.danger} align="right">
        {done ? formatSec(row.timeSec!) : player?.female ? "Не успела" : "Не успел"}
      </Txt>
      <Txt x={POINTS_RIGHT - 220} y={y + 8} w={220} size={25} color={done ? INK.good : INK.sub} align="right">
        {done ? `+${row.points}` : "0"}
      </Txt>
      <div style={{ position: "absolute", left: 31, top: y + ROW_STEP, width: 762, height: 1, background: "#DBE0D0" }} />
    </>
  );
}

/** «Результаты раунда»: time and points of everyone, the leader cheering next to the table. */
export default function ResultsScene({ state, onNext }: { state: GameState; onNext: () => void }) {
  const o = state.lastOutcome;
  const round = o?.roundId ?? state.currentRound ?? 1;
  const rows = o?.rows ?? [];
  const leader = state.players.find((p) => p.playerId === o?.firstDoneId);
  const byPlayer = (id: string) => state.players.find((p) => p.playerId === id);

  return (
    <div className="anim-scene" style={{ position: "absolute", inset: 0 }}>
      <Backdrop name={`r${round}`} />
      {leader ? (
        <Figure id={leader.characterId} pose="victory" live={false} cx={1049.5} bottom={720 - 483} h={405} className="anim-pop" alt={leader.shortName} />
      ) : (
        <Figure id="mulyazh" pose="smug" cx={1049.5} bottom={720 - 483} h={405} className="anim-pop" alt="Мистер Муляж" />
      )}

      <Panel x={43} y={34} w={824} h={651} r={31} className="anim-pop">
        <Txt x={27} y={21} size={52}>
          Результаты раунда
        </Txt>
        <Txt x={30} y={85} size={23} weight={700} color={INK.sub}>
          Закрыл быстрее — получил больше очков
        </Txt>
        <Txt x={95} y={136} size={17} color={INK.sub}>
          Игрок
        </Txt>
        <Txt x={TIME_RIGHT - 220} y={136} w={220} size={17} color={INK.sub} align="right">
          Время
        </Txt>
        <Txt x={POINTS_RIGHT - 220} y={136} w={220} size={17} color={INK.sub} align="right">
          Очки
        </Txt>
        {rows.map((row, k) => (
          <div key={row.playerId} className="anim-rise" style={{ position: "absolute", inset: 0, animationDelay: `${120 + 60 * k}ms`, pointerEvents: "none" }}>
            <Row row={row} k={k} player={byPlayer(row.playerId)} />
          </div>
        ))}
      </Panel>

      <Btn x={928} y={437} w={282} h={49} r={15} bg="#FFD76C" border="#D9AA44" size={19} onClick={onNext} className="anim-pop" style={{ animationDelay: "260ms" }}>
        {round >= 4 ? "К финалу" : "К следующему раунду"}
      </Btn>

      <Panel x={895} y={497} w={341} h={170} r={26} className="anim-rise" style={{ animationDelay: "180ms" }}>
        <Fit src="/assets/art/skippy.webp" x={10} y={19} w={58} h={107} />
        <Txt x={75} y={16} w={250} size={19} weight={700} lh={23 / 19}>
          {"100 за закрытие задачи\n+10 за каждую полную\nсекунду остатка"}
        </Txt>
        <Txt x={75} y={102} w={250} size={16} weight={700} color={INK.danger}>
          Тайм-аут — 0 очков
        </Txt>
      </Panel>
    </div>
  );
}
