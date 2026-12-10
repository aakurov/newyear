import { useState } from "react";
import type { CharacterId, GameState, PlayerState } from "../../../shared/types";
import { CHARACTERS, ROUNDS, SHOUT_PRESETS, formatSec, placeLabel, pointsFor } from "../../../shared/roster";
import { socket } from "../../lib/socket";
import { sfxClick, sfxPop } from "../../lib/sfx";
import { CheckIcon, LockIcon, TickIcon } from "../../components/icons";
import { HEADS, Illus, PhoneBtn, PhoneHead } from "./PhoneUi";

/* ---- Lobby: pick yourself ------------------------------------------------------------------------ */

/** «Выбери себя» — eight cards; taken seats are dimmed, the chosen one turns amber. */
export function CharacterPicker({
  state,
  selected,
  joining,
  error,
  onSelect,
  onJoin
}: {
  state: GameState;
  selected: CharacterId | null;
  joining: boolean;
  error: string | null;
  onSelect: (id: CharacterId) => void;
  onJoin: () => void;
}) {
  const chosen = CHARACTERS.find((c) => c.id === selected) ?? null;
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" />
      <div className="p-body">
        <h1 className="p-title anim-rise">Выбери себя</h1>
        <p className="p-sub">Нажми на свое имя, чтобы занять место</p>
        <div className="pick-grid stagger">
          {CHARACTERS.map((c) => {
            const holder = state.players.find((p) => p.characterId === c.id);
            // A bot's or a dropped phone's seat can be taken over; a colleague who is online keeps theirs.
            const free = !holder || holder.isBot || !holder.connected;
            const mine = selected === c.id;
            const cls = mine ? "pick-mine" : !free ? "pick-taken" : "";
            return (
              <button
                type="button"
                key={c.id}
                className={`pick-card ${cls}`}
                disabled={!free}
                aria-pressed={mine}
                onClick={() => {
                  sfxClick();
                  onSelect(c.id);
                }}
              >
                <span className="pick-pad">
                  <img src={c.portraitUrl} alt="" draggable={false} />
                </span>
                <span className="pick-name">{c.shortName}</span>
                {mine ? (
                  <>
                    <span className="pick-status">Выбрано</span>
                    <span className="pick-lock" style={{ right: 12, top: 10 }}>
                      <TickIcon size={15} color="#705019" />
                    </span>
                  </>
                ) : !free ? (
                  <>
                    <span className="pick-lock">
                      <LockIcon size={13} />
                    </span>
                    <span className="pick-status">Место занято</span>
                  </>
                ) : holder ? (
                  <span className="pick-status">Место свободно</span>
                ) : (
                  <span className="pick-status">Свободно</span>
                )}
              </button>
            );
          })}
        </div>
        {error && (
          <div className="pick-error anim-pop" role="alert">
            {error}
          </div>
        )}
        <div className="p-bottom">
          <PhoneBtn onClick={onJoin} disabled={!chosen || joining}>
            {joining ? "Подключаемся…" : chosen ? `Войти как ${chosen.shortName}` : "Выбери себя на карточке"}
          </PhoneBtn>
        </div>
      </div>
    </>
  );
}

/** «Ты в игре!» — the seat is taken, wait for the host to start. */
export function ReadyScreen({
  me,
  count,
  leaving,
  onLeave
}: {
  me: PlayerState;
  count: number;
  leaving: boolean;
  onLeave: () => void;
}) {
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами">
        <span className="p-head-chip anim-pop" style={{ background: "#246044", color: "#F6FFEC" }}>
          В игре
        </span>
      </PhoneHead>
      <div className="p-body">
        <h1 className="p-title anim-rise">Ты в игре!</h1>
        <p className="p-sub">
          {me.shortName} в команде. Жди начала раунда.
        </p>
        <Illus bg="valley" characterId={me.characterId} pose="idle" />
        <div className="p-name-lg">{me.name}</div>
        <div style={{ marginTop: 6, textAlign: "center", fontSize: 17, fontWeight: 700, color: "#415C71" }}>В команде {count} из 8</div>
        <div className="p-bottom">
          <PhoneBtn className="p-btn-white" onClick={onLeave} disabled={leaving}>
            {leaving ? "Освобождаем место…" : "Сменить персонажа"}
          </PhoneBtn>
        </div>
      </div>
    </>
  );
}

/** Intro and route boards: «Следи за ТВ» until the trap springs. */
export function FollowTvScreen({ state }: { state: GameState }) {
  const route = state.phase === "route";
  const meta = ROUNDS[state.currentRound ?? 1];
  const sub = route
    ? `Скоро Муляж запустит ${meta.id === 1 ? "первую" : "следующую"} ловушку: ${meta.short}.`
    : state.introStep < 2
      ? "Муляж крадет акты. Смотри на общем экране."
      : "Скоро Муляж запустит первую ловушку.";
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right={route ? `Раунд ${meta.id} из 4` : "Скоро"} rightStyle={{ color: "#235E46" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise" key={state.phase}>
          Следи за ТВ
        </h1>
        <p className="p-sub">{sub}</p>
        <Illus bg="valley" src="/assets/sprites/mulyazh_peek_folder.webp" />
        <p className="p-sub p-center" style={{ marginTop: 24, fontSize: 20, fontWeight: 700, lineHeight: "36px" }}>
          Когда раунд начнется, появится для тебя задание.
        </p>
      </div>
    </>
  );
}

/* ---- After the task ------------------------------------------------------------------------------- */

const WIN_TITLE: Record<number, string> = { 1: "Задача закрыта!", 2: "Капча пройдена", 3: "Прод запущен", 4: "Замечания пойманы" };
const MISS_SUB: Record<number, string> = { 1: "Задача осталась в работе", 2: "Проверка осталась незавершенной", 3: "Серверы остались отключены", 4: "Замечания дошли до заказчиков" };
const OUT_TITLE: Record<number, string> = { 1: "Вечный созвон", 2: "Ты — нейросеть", 3: "Улетел в бэкап", 4: "Инструктаж ИБ" };

/** The task is closed: own time, points and place; the common table is on the TV. */
export function DoneScreen({ state, me, waiting }: { state: GameState; me: PlayerState; waiting: boolean }) {
  const round = state.currentRound ?? 1;
  const meta = ROUNDS[round];
  const time = state.roundTimes[me.playerId] ?? null;
  const row = state.lastOutcome?.rows.find((r) => r.playerId === me.playerId);
  const times = Object.values(state.roundTimes).sort((a, b) => a - b);
  const points = row ? row.points : time !== null ? pointsFor(time, meta.durationSec) : 0;
  const place = row ? row.place : time !== null ? times.indexOf(time) + 1 : null;
  const finished = row ? (state.lastOutcome?.rows.filter((r) => r.timeSec !== null).length ?? 0) : times.length;
  return (
    <>
      <PhoneHead bg={HEADS.done.bg} line={HEADS.done.line} dot={HEADS.done.dot} title={`Раунд ${round} из 4`} right="Задание выполнено" rightStyle={{ color: "#235E46" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise" key={waiting ? "w" : "r"}>
          {waiting ? "Готово! Ждем остальных" : WIN_TITLE[round]}
        </h1>
        <p className="p-sub">{waiting ? "Твоя задача закрыта. Дождемся остальных — и покажем итоги." : "Задание выполнено. Твои очки — в итогах."}</p>
        {/* two lines of title while the others play: the smaller illustration keeps the card on screen */}
        <Illus bg={`r${round}`} characterId={me.characterId} pose="victory" short={waiting} check />
        <div className="p-card anim-pop" style={{ marginTop: 13.5 }}>
          {time !== null ? `${formatSec(time)} · +${points} очков` : `+${points} очков`}
          <small>{place === null || finished < 2 ? "Быстрее всех в раунде" : placeLabel(place)}</small>
        </div>
        <div className="p-foot">Общий результат — на ТВ</div>
      </div>
    </>
  );
}

/** The timer ran out: nothing scored, and a trapped colleague is out of the game. */
export function FailScreen({ state, me }: { state: GameState; me: PlayerState }) {
  const round = state.currentRound ?? 1;
  const out = !me.alive && me.eliminatedInRound === round;
  return (
    <>
      <PhoneHead bg={HEADS.fail.bg} title={`Раунд ${round} из 4`} titleStyle={{ fontSize: 18, fontWeight: 800, color: "#8B453F" }} />
      <div className="p-body">
        <h1 className="p-title p-center anim-rise">{round === 4 ? "Муляж добежал" : "Время вышло"}</h1>
        <p className="p-sub p-center" style={{ fontSize: 19, fontWeight: 700, color: "#8B453F" }}>
          {MISS_SUB[round]}
        </p>
        <Illus bg={`r${round}`} characterId={me.characterId} pose="panic" short />
        <div className="p-card p-card-fail anim-pop" style={{ marginTop: 26.8, fontSize: 32, lineHeight: "38px" }}>
          0 очков
          {out && me.eliminatedReason && <small style={{ color: "#8B453F" }}>Ты выбываешь: {me.eliminatedReason}</small>}
        </div>
        <div className="p-foot">Общий результат — на ТВ</div>
      </div>
    </>
  );
}

/* ---- Out of the game: cheer from the phone -------------------------------------------------------- */

/** Four ready-made shouts; each one flies onto the TV as a speech bubble. */
export function ShoutBoard() {
  const [sent, setSent] = useState<number | null>(null);
  const shout = (text: string, i: number) => {
    if (sent !== null) return;
    sfxPop();
    socket.emit("player:shout", { text });
    setSent(i);
    window.setTimeout(() => setSent(null), 1300);
  };
  return (
    <div className="shout-list stagger">
      {SHOUT_PRESETS.map((text, i) => (
        <button
          type="button"
          key={text}
          className={`p-btn p-btn-white shout-btn${sent === i ? " shout-sent" : ""}`}
          onClick={() => shout(text, i)}
          aria-live="polite"
        >
          {sent === i ? (
            <span className="anim-pop" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <CheckIcon size={18} /> Отправлено
            </span>
          ) : (
            text
          )}
        </button>
      ))}
    </div>
  );
}

function WatchLine({ state }: { state: GameState }) {
  const round = state.phase === "round";
  return (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "0 22px", marginTop: 11, fontSize: 16, fontWeight: 800, color: "#466174" }}>
      <span>{round ? `Идет раунд ${state.currentRound} ·` : state.phase === "awards" ? "Игра завершена" : "Ждем ведущего"}</span>
      {round && (
        <span style={{ fontSize: 20, color: state.timerLeft <= 5 ? "#AE2335" : "#225AA5", fontVariantNumeric: "tabular-nums" }}>
          {String(Math.floor(state.timerLeft / 60)).padStart(2, "0")}:{String(state.timerLeft % 60).padStart(2, "0")}
        </span>
      )}
    </div>
  );
}

/** «Вечный созвон»: eliminated, but still allowed to shout hints at the TV. */
export function EliminatedScreen({ state, me }: { state: GameState; me: PlayerState }) {
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right="Зритель" rightStyle={{ color: "#933E43" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise">{OUT_TITLE[me.eliminatedInRound ?? 1]}</h1>
        <p className="p-sub">{me.female ? "Ты выбыла" : "Ты выбыл"}, но все еще можешь подсказывать залу.</p>
        <WatchLine state={state} />
        <div className="who">
          <span className="who-pad">
            <img src={me.portraitUrl} alt="" draggable={false} />
          </span>
          <span className="who-name">{me.name}</span>
        </div>
        <p className="p-sub" style={{ marginTop: 15.7, fontSize: 23, fontWeight: 800, lineHeight: "28px", color: "#263A51" }}>
          Отправь реплику на ТВ
        </p>
        <ShoutBoard />
      </div>
    </>
  );
}

/** Someone opened /play without taking a seat while the game runs: they cheer from the hall. */
export function SpectatorScreen({ state }: { state: GameState }) {
  const finished = state.phase === "finale" || state.phase === "awards";
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right="Зритель" rightStyle={{ color: "#933E43" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise">{finished ? "Партия завершилась" : "Ты зритель"}</h1>
        <p className="p-sub">{finished ? "Когда ведущий откроет лобби, здесь можно будет выбрать персонажа." : "Игра уже идет — болей за команду и подсказывай залу."}</p>
        {!finished && (
          <>
            <WatchLine state={state} />
            <p className="p-sub" style={{ marginTop: 40, fontSize: 23, fontWeight: 800, lineHeight: "28px", color: "#263A51" }}>
              Отправь реплику на ТВ
            </p>
            <ShoutBoard />
          </>
        )}
      </div>
    </>
  );
}

/** «Твой итог» — the nomination the player takes home. */
export function NominationScreen({ state, me }: { state: GameState; me: PlayerState }) {
  const award = state.finale?.awards.find((a) => a.winnerCharacterId === me.characterId) ?? null;
  const title = award ? award.title : me.alive ? (me.female ? "Победительница" : "Победитель") : OUT_TITLE[me.eliminatedInRound ?? 1];
  const color = award ? "#78521A" : me.alive ? "#245A3D" : "#8B453F";
  // «Повелитель костылей» and the like must stay on one line of a 390 px phone
  const size = Math.max(24, Math.min(34, Math.floor(346 / (0.6 * Math.max(1, title.length)))));
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" right="Игра завершена" rightStyle={{ color: "#235E46" }} />
      <div className="p-body">
        <h1 className="p-title anim-rise">Твой итог</h1>
        <p className="p-sub">Команда вернула акты ФГИС ТП</p>
        <Illus bg="r4" characterId={me.characterId} pose={me.alive ? "victory" : "idle"} check={me.alive} />
        <div className="anim-pop" style={{ marginTop: 14, padding: "0 22px", textAlign: "center", fontSize: size, fontWeight: 800, lineHeight: `${size + 7}px`, color, whiteSpace: "nowrap" }}>
          {title}
        </div>
        {award && <p className="p-sub p-center" style={{ marginTop: 6 }}>{award.criterion}</p>}
        <div className="anim-rise" style={{ marginTop: 6.2, padding: "0 22px", textAlign: "center", fontSize: 22, fontWeight: 700, lineHeight: "26px", color: "#263A51" }}>
          {me.name}
          <span style={{ display: "block", marginTop: 4, fontSize: 17, fontWeight: 700, color: "#415C71" }}>{me.score} очков за игру</span>
        </div>
      </div>
    </>
  );
}

/** Before the first state arrives. */
export function BootScreen() {
  return (
    <>
      <PhoneHead bg={HEADS.lobby.bg} line={HEADS.lobby.line} dot={HEADS.lobby.dot} title="Охота за актами" />
      <div className="p-body">
        <h1 className="p-title anim-rise">Подключаемся к игре…</h1>
        <p className="p-sub">Проверь мобильный интернет. Вкладка откроется сама.</p>
        <div className="p-bottom">
          <div className="p-btn p-btn-white p-btn-r12" style={{ color: "#415C71" }} aria-hidden="true">
            <span className="anim-blink">Ожидаем сервер</span>
          </div>
        </div>
      </div>
    </>
  );
}
