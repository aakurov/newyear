import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { JIRA_AMBUSH, JIRA_HINTS, JIRA_INVITES, JIRA_TASK_KEY, JIRA_TASK_TITLE, REACTION_MS, type Invite, type InviteTone } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop } from "../../lib/sfx";
import { CheckIcon, CrossIcon } from "../../components/icons";
import { SkippyHint } from "./PhoneUi";
import { useReactionWindow } from "../../lib/hooks";

const TONE: Record<InviteTone, string> = { blue: "#D9EBFE", yellow: "#FFE9A8", pink: "#FFDCD4", purple: "#F1DCF9", cream: "#FBEFD6" };

/** A window's place in the pile, from the card's bottom edge: the back one shows its top-left corner. */
const SLOTS = [
  { left: 8, bottom: 32 },
  { left: 24, bottom: 12 }
];

type Status = "В работе" | "На проверке" | "Готово";
/** windows → the bell → the task (menu, confirm); a missed bell brings the windows back. */
type Stage = "windows" | "bell" | "task" | "menu" | "confirm";

/**
 * Round 1 «Завал созвонов»: Mr. Mulyazh's invites lie on top of the Jira task; only the top window's
 * blue cross closes anything. Once they are gone he reaches for the bell — mute it within 2.6 seconds
 * or two more invites land on the task. Then the task goes to «Готово» past the «На проверке» trap.
 */
export default function Round1Jira({ state, onWin }: { state: GameState; onWin: () => void }) {
  const [stack, setStack] = useState<Invite[]>(JIRA_INVITES);
  const [closing, setClosing] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [nudge, setNudge] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("windows");
  const [status, setStatus] = useState<Status>("В работе");
  const [hint, setHint] = useState(JIRA_HINTS.start);
  const busy = useRef(false);
  /** Mr. Mulyazh reaches for the bell once per round. */
  const rung = useRef(false);
  const stageNow = useRef(stage);
  stageNow.current = stage;
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const closeTop = () => {
    const top = stack[stack.length - 1];
    if (!top || busy.current || stageNow.current !== "windows" || closing) return;
    busy.current = true;
    setClosing(top.id);
    sfxClick();
    later(() => {
      const remaining = stack.filter((w) => w.id !== top.id);
      busy.current = false;
      setClosing(null);
      if (remaining.length > 0) {
        setStack(remaining);
        setHint(JIRA_HINTS.left1);
        return;
      }
      // The task is free — and Mr. Mulyazh reaches for the bell. A missed bell costs two more windows.
      if (!rung.current) {
        rung.current = true;
        setStage("bell");
        setHint(JIRA_HINTS.bell);
        return;
      }
      setStack([]);
      setStage("task");
      setHint(JIRA_HINTS.menu);
    }, 190);
  };

  const bar = useReactionWindow(stage === "bell", state.paused, REACTION_MS, () => {
    // The bell got through: two more windows land on the task, and it is free again once they are closed.
    sfxFail();
    setStack(JIRA_AMBUSH);
    setFresh(JIRA_AMBUSH.map((w) => w.id));
    setStage("windows");
    setHint(JIRA_HINTS.missed);
  });

  const mute = () => {
    if (stageNow.current !== "bell") return;
    sfxPop();
    setStage("task");
    setHint(JIRA_HINTS.muted);
  };

  const openMenu = () => {
    if (stageNow.current !== "task") return;
    sfxClick();
    setStage("menu");
    setHint(JIRA_HINTS.pick);
  };

  const pickStatus = (next: Exclude<Status, "В работе">) => {
    if (next === "Готово") {
      setStatus("Готово");
      setStage("confirm");
      setHint(JIRA_HINTS.confirm);
      sfxPop();
      return;
    }
    // «На проверке» looks like progress but leaves the task open.
    setStatus("На проверке");
    setStage("task");
    setHint(JIRA_HINTS.wrongStatus);
    setNudge("task");
    sfxFail();
    later(() => setNudge(null), 450);
  };

  const cancelClose = () => {
    setStatus("В работе");
    setStage("task");
    setHint(JIRA_HINTS.menu);
  };

  const confirmClose = () => {
    if (stageNow.current !== "confirm") return;
    onWin();
  };

  return (
    <>
      <h1 className="p-title-md rt">Завал созвонов</h1>
      <p className="p-sub-md">Закрой задачу до следующего звонка.</p>

      <section className={`jira${nudge === "task" ? " anim-shake" : ""}`} aria-label="Задача в Jira">
        <div className="jira-bar">
          <img src="/assets/ui/jira_badge.webp" alt="" draggable={false} className="ui-ico-jira" />
          <span>
            Jira <i>/</i> {JIRA_TASK_KEY}
          </span>
        </div>
        <h2 className="jira-title">{JIRA_TASK_TITLE}</h2>
        <div className="jira-label">Статус задачи</div>
        <div className={`jira-status${status === "Готово" ? " jira-status-done" : status === "На проверке" ? " jira-status-review" : ""}`} aria-live="polite">
          {status}
        </div>

        {stage === "bell" && (
          <>
            <button type="button" className="jira-bell anim-pop" onClick={mute} aria-label="Заглушить звонок Муляжа">
              <img src="/assets/rounds/mulyazh-bell.webp" alt="" draggable={false} className="anim-ring" />
            </button>
            <button type="button" className="jira-mute" onClick={mute}>
              {/* how much of the 2.6 seconds is left */}
              <span ref={bar} className="fx-window" aria-hidden="true" />
              Заглушить звонок
            </button>
          </>
        )}

        {/* under the windows there is nothing to press: the button appears with the task and gives way to the menu */}
        {stage === "task" && (
          <button type="button" className="jira-change jira-green" onClick={openMenu}>
            Изменить статус
          </button>
        )}

        {/* both take the button's place, so the task stays readable above them */}
        {stage === "menu" && (
          <div className="jira-menu anim-pop" role="menu" aria-label="Статус задачи">
            <button type="button" role="menuitem" onClick={() => pickStatus("На проверке")}>
              На проверке
            </button>
            <button type="button" role="menuitem" className="jira-ok" onClick={() => pickStatus("Готово")}>
              Готово
            </button>
          </div>
        )}

        {stage === "confirm" && (
          <div className="jira-confirm anim-pop" role="group" aria-label="Подтверждение статуса">
            <b>
              Закрыть {JIRA_TASK_KEY}?
            </b>
            <div className="jira-confirm-row">
              <button type="button" className="jira-confirm-no" onClick={cancelClose}>
                Отмена
              </button>
              <button type="button" className="jira-confirm-yes" onClick={confirmClose}>
                Подтвердить
              </button>
            </div>
          </div>
        )}

        {stage === "windows" &&
          stack.map((invite, i) => {
            const top = i === stack.length - 1;
            const slot = SLOTS[Math.min(i, SLOTS.length - 1)];
            return (
              <div
                key={invite.id}
                className={`invite${top ? "" : " invite-back"}${closing === invite.id ? " anim-away" : ""}`}
                style={{ left: slot.left, bottom: slot.bottom, zIndex: 5 + i }}
              >
                <div className={`invite-box${fresh.includes(invite.id) ? " anim-drop" : ""}${nudge === invite.id ? " anim-shake" : ""}`}>
                  <span className="invite-tone" style={{ background: TONE[invite.tone] }} />
                  <img src="/assets/ui/calendar_bell.webp" alt="" draggable={false} className="invite-bell" />
                  <div className="invite-text">
                    <div className="invite-title">{invite.title}</div>
                    <div className="invite-sub">{invite.sub}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`invite-x${top ? " invite-x-top" : ""}`}
                  aria-label={top ? `Закрыть «${invite.title}»` : "Сначала закрой верхнее окно"}
                  onClick={() => {
                    if (!top) {
                      // A grey cross never closes anything: the window just refuses.
                      setNudge(invite.id);
                      sfxFail();
                      later(() => setNudge(null), 450);
                      return;
                    }
                    closeTop();
                  }}
                >
                  <CrossIcon size={20} />
                </button>
              </div>
            );
          })}
      </section>

      <SkippyHint text={hint} />
    </>
  );
}
