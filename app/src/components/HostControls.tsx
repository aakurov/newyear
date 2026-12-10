import { useEffect, useState } from "react";
import type { GameState } from "../../shared/types";
import { ROUNDS, clock, joinNames } from "../../shared/roster";
import { socket } from "../lib/socket";
import { AlertIcon } from "./icons";

export interface HostControlProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  /** Print «Раунд N из 4 / …» above the controls (the drawer on the TV has no other headline). */
  showPhase?: boolean;
}

/** Everything the host can do at the restaurant, in the order of the mockup's «Пульт ведущего». */
export default function HostControls({ state, muted, onToggleMute, showPhase = true }: HostControlProps) {
  const phase = state.phase;
  const round = state.currentRound ?? 1;
  const meta = ROUNDS[round];
  const [url, setUrl] = useState(state.joinUrl);
  const [resetArmed, setResetArmed] = useState(false);
  useEffect(() => setUrl(state.joinUrl), [state.joinUrl]);
  useEffect(() => {
    if (!resetArmed) return;
    const t = window.setTimeout(() => setResetArmed(false), 3500);
    return () => window.clearTimeout(t);
  }, [resetArmed]);

  const lost = state.players.filter((p) => !p.isBot && !p.connected);
  const trapped = state.players.filter((p) => state.trappedIds.includes(p.playerId));
  const active = Object.values(state.playerStatuses);
  const done = active.filter((s) => s === "done").length;
  const bots = state.players.filter((p) => p.isBot).length;
  const humans = state.players.length - bots;

  return (
    <div className="ctl">
      {phase !== "lobby" && showPhase && (
        <div className="ctl-phase">
          {/* After the last round the game is in the finale or on the board, not in «round 4». */}
          {phase === "finale" || phase === "awards" ? (
            phase === "finale" ? "Финал" : "Награды"
          ) : (
            <>
              Раунд {round} из 4 <span>/ {meta.short}</span>
            </>
          )}
        </div>
      )}

      {lost.length > 0 && phase === "round" && (
        <div className="ctl-alert" role="alert">
          <AlertIcon />
          <div>
            <div className="ctl-alert-title">У игрока пропала связь</div>
            <div className="ctl-alert-sub">
              {joinNames(lost)} · осталось {clock(state.timerLeft)}
            </div>
          </div>
        </div>
      )}

      {phase === "lobby" && (
        <section className="ctl-card">
          <h3>Подготовка игры</h3>
          <p className="ctl-note">
            Игроков: <b>{humans}</b>
            {bots > 0 && (
              <>
                {" "}
                · ботов: <b>{bots}</b>
              </>
            )}{" "}
            · мест: 8
          </p>
          <label className="ctl-label" htmlFor="join-url">
            Ссылка для подключения
          </label>
          <div className="ctl-row">
            <input
              id="join-url"
              className="ctl-input"
              value={url}
              placeholder="Адрес игры или туннеля"
              inputMode="url"
              autoComplete="off"
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => socket.emit("host:setJoinUrl", url.trim())}
              onKeyDown={(e) => {
                if (e.key === "Enter") socket.emit("host:setJoinUrl", url.trim());
              }}
            />
            <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:setJoinUrl", url.trim())}>
              Обновить QR
            </button>
          </div>
          <div className="ctl-sub">Проверка перед стартом</div>
          <div className="ctl-row">
            <button type="button" className="btn btn-white ctl-btn" onClick={() => socket.emit("host:addBots", { count: 1 })} disabled={state.players.length >= 8}>
              Добавить бота
            </button>
            <button type="button" className="btn btn-white ctl-btn" onClick={() => socket.emit("host:addBots", { fill: true })} disabled={state.players.length >= 8}>
              Заполнить места
            </button>
            <button type="button" className="btn btn-white ctl-btn" onClick={() => socket.emit("host:removeBots")} disabled={bots === 0}>
              Удалить ботов
            </button>
          </div>
          <button type="button" className="btn ctl-btn ctl-btn-amber" onClick={() => socket.emit("host:startGame")} disabled={state.players.length === 0}>
            В прод!
          </button>
        </section>
      )}

      {phase === "intro" && (
        <section className="ctl-card">
          <h3>Завязка</h3>
          <p className="ctl-note">
            Кадр {state.introStep + 1} из 7 · идет сама
          </p>
          <div className="ctl-row">
            <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:nextStep")}>
              Дальше
            </button>
            <button type="button" className="btn btn-white ctl-btn" onClick={() => socket.emit("host:skipIntro")}>
              Пропустить завязку
            </button>
          </div>
        </section>
      )}

      {(phase === "route" || phase === "brief" || phase === "rules") && (
        <section className="ctl-card">
          <h3>{phase === "route" ? "Маршрут" : phase === "brief" ? "Завязка на телефонах" : "Правила на телефонах"}</h3>
          {trapped.length > 0 && (
            <p className="ctl-note">
              В ловушке: <b>{joinNames(trapped)}</b>
            </p>
          )}
          <p className="ctl-note">
            {phase === "route"
              ? "Через несколько секунд на телефонах появится завязка «Что сделал Муляж»."
              : phase === "brief"
                ? (
                    <>
                      Что сделал Муляж · <b>{clock(state.timerLeft)}</b>
                    </>
                  )
                : (
                    <>
                      Старт через <b>{clock(state.timerLeft)}</b>
                    </>
                  )}
          </p>
          <div className="ctl-row">
            <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:nextStep")}>
              {phase === "route" ? "К завязке" : phase === "brief" ? "Показать правила сейчас" : "Начать раунд сейчас"}
            </button>
          </div>
        </section>
      )}

      {phase === "round" && (
        <section className="ctl-card">
          <h3>Раунд</h3>
          <p className="ctl-note">
            Справились <b>{done}</b> из <b>{active.length}</b> · {clock(state.timerLeft)}
            {state.paused ? " · пауза" : ""}
          </p>
          <div className="ctl-row">
            <button type="button" className="btn ctl-btn ctl-btn-amber" onClick={() => socket.emit("host:togglePause")}>
              {state.paused ? "Продолжить" : "Пауза"}
            </button>
            <button type="button" className="btn btn-white ctl-btn" onClick={() => socket.emit("host:skipTimer")} disabled={state.timerLeft <= 1}>
              Пропустить таймер
            </button>
            <button type="button" className="btn btn-white ctl-btn" onClick={onToggleMute} aria-pressed={muted}>
              {muted ? "Включить звук" : "Выключить звук"}
            </button>
          </div>
          <div className="ctl-sub">Выбрать командный исход</div>
          <div className="ctl-row">
            <button type="button" className="btn btn-green ctl-btn" onClick={() => socket.emit("host:forceResolve", "success")}>
              Коллеги спасены
            </button>
            <button type="button" className="btn btn-pink ctl-btn" onClick={() => socket.emit("host:forceResolve", "fail")}>
              Время вышло
            </button>
          </div>
          <p className="ctl-note">«Коллеги спасены» закрывает задачи за всех, кто еще играет, — выручка для зависшего телефона.</p>
        </section>
      )}

      {(phase === "outcome" || phase === "results" || phase === "finale") && (
        <section className="ctl-card">
          <h3>{phase === "outcome" ? "Итог раунда" : phase === "results" ? "Таблица" : "Финал"}</h3>
          <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:nextStep")}>
            {phase === "outcome" ? "К результатам" : phase === "results" ? (round >= 4 ? "К финалу" : "К следующему раунду") : "К наградам"}
          </button>
        </section>
      )}

      {(phase === "awards" || phase === "finale") && (
        <section className="ctl-card">
          <h3>Еще раз</h3>
          <div className="ctl-row">
            <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:restart", { keepPlayers: true })}>
              Рестарт с командой
            </button>
          </div>
        </section>
      )}

      <section className="ctl-card">
        <h3>Общее</h3>
        {phase !== "round" && (
          <div className="ctl-row">
            <button type="button" className="btn btn-white ctl-btn" onClick={onToggleMute} aria-pressed={muted}>
              {muted ? "Включить звук" : "Выключить звук"}
            </button>
          </div>
        )}
        {phase !== "lobby" && phase !== "awards" && phase !== "finale" && (
          <div className="ctl-row">
            <button type="button" className="btn ctl-btn" onClick={() => socket.emit("host:restart", { keepPlayers: true })}>
              Рестарт с командой
            </button>
          </div>
        )}
        <div className="ctl-row">
          {resetArmed ? (
            <button type="button" className="btn btn-white ctl-btn btn-danger-text" onClick={() => { setResetArmed(false); socket.emit("host:restart", { keepPlayers: false }); }}>
              Точно сбросить? Да
            </button>
          ) : (
            <button type="button" className="btn btn-white ctl-btn btn-danger-text" onClick={() => setResetArmed(true)}>
              Сбросить состав
            </button>
          )}
          <a className="btn btn-white ctl-btn" href="/host">
            К лобби · демо
          </a>
        </div>
      </section>
    </div>
  );
}
