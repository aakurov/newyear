import { useEffect, useRef, useState } from "react";
import type { GameState } from "../../../shared/types";
import { JIRA_HINTS, JIRA_INVITES, JIRA_SPAM, JIRA_SPAM_COUNT, type Invite, type InviteTone } from "../../../shared/games";
import { sfxClick, sfxFail, sfxPop, sfxSuccess } from "../../lib/sfx";
import { CrossIcon } from "../../components/icons";
import { SkippyHint } from "./PhoneUi";

const TONE: Record<InviteTone, string> = { blue: "#D9EBFE", yellow: "#FFF0CC", pink: "#FFDCD4", purple: "#F1DCF9", cream: "#FBEFD6" };

/** Cascade of the invite windows: back to front (the front one lies lowest, its header is fully visible). */
const SLOTS = [
  { x: 15, y: 0.83, w: 312 },
  { x: 46, y: 82, w: 291 },
  { x: 7, y: 171.29, w: 315 },
  { x: 33, y: 275.02, w: 304 }
];

type Status = "В работе" | "На проверке" | "Готово";

/**
 * Round 1 «Завал созвонов»: Mr. Mulyazh's invites lie on top of the Jira task. Only the top window's
 * blue cross closes anything; two more invites drop in while the player digs. Then the task goes
 * to «Готово» past the «На проверке» trap.
 */
export default function Round1Jira({ onWin }: { state: GameState; onWin: () => void }) {
  const [stack, setStack] = useState<Invite[]>(JIRA_INVITES);
  const [closing, setClosing] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [closes, setCloses] = useState(0);
  const [spamLeft, setSpamLeft] = useState(JIRA_SPAM_COUNT);
  const [step, setStep] = useState<"windows" | "task" | "menu" | "confirm">("windows");
  const [status, setStatus] = useState<Status>("В работе");
  const [hint, setHint] = useState(JIRA_HINTS.start);
  const busy = useRef(false);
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
    if (!top || busy.current || step !== "windows" || closing) return;
    busy.current = true;
    setClosing(top.id);
    sfxClick();
    later(() => {
      const remaining = stack.filter((w) => w.id !== top.id);
      const nextCloses = closes + 1;
      // One more invite lands after the first and after the third closed window.
      const spam = spamLeft > 0 && remaining.length > 0 && (nextCloses === 1 || nextCloses === 3) ? JIRA_SPAM[JIRA_SPAM_COUNT - spamLeft] : null;
      if (spam) {
        setStack([...remaining, spam]);
        setFresh(spam.id);
        setSpamLeft((n) => n - 1);
        setHint(spam.hint);
      } else {
        setStack(remaining);
        if (remaining.length === 3) setHint(JIRA_HINTS.left3);
        else if (remaining.length === 2) setHint(JIRA_HINTS.left2);
        else if (remaining.length === 1) setHint(JIRA_HINTS.left1);
        else {
          setHint(JIRA_HINTS.menu);
          setStep("task");
        }
      }
      setCloses(nextCloses);
      setClosing(null);
      busy.current = false;
    }, 190);
  };

  const pickStatus = (next: Status) => {
    if (next === "Готово") {
      setStatus("Готово");
      setStep("confirm");
      setHint(JIRA_HINTS.confirm);
      sfxPop();
      return;
    }
    // «На проверке» looks like progress but leaves the task open.
    setStatus("На проверке");
    setStep("task");
    setHint(JIRA_HINTS.wrongStatus);
    setNudge("task");
    sfxFail();
    later(() => setNudge(null), 450);
  };

  return (
    <>
      <div className={`jira${nudge === "task" ? " anim-shake" : ""}`}>
        <div className="jira-bar">
          <img src="/assets/ui/jira_badge.webp" alt="" draggable={false} className="ui-ico-jira" />
          <span>
            Jira <i>/</i> ФГИС-42
          </span>
        </div>
        <div className="jira-title">{"Загрузить\nподписанные акты"}</div>
        <div className={`jira-chip${status === "На проверке" ? " jira-chip-review" : status === "Готово" ? " jira-chip-done" : ""}`}>{status}</div>
        <div className="jira-desc">{"Акты проверены и готовы\nк публикации."}</div>
        <div className="jira-line" />
        <div className="jira-label">Статус задачи</div>

        {step === "windows" && <div className="jira-action">Готово</div>}
        {step !== "windows" && (
          <button type="button" className="jira-action jira-change" onClick={() => (step === "confirm" ? null : setStep("menu"))}>
            Изменить статус
          </button>
        )}

        {step === "menu" && (
          <div className="jira-menu anim-pop" role="menu">
            <button type="button" role="menuitem" onClick={() => pickStatus("На проверке")}>
              На проверке
            </button>
            <button type="button" role="menuitem" className="jira-ok" onClick={() => pickStatus("Готово")}>
              Готово
            </button>
          </div>
        )}

        {step === "confirm" && (
          <div className="jira-confirm anim-pop" role="dialog" aria-label="Закрыть задачу">
            <b>Закрыть ФГИС-42?</b>
            <span>Статус изменится на «Готово».</span>
            <button type="button" onClick={onWin}>
              Подтвердить
            </button>
          </div>
        )}

        {stack.map((invite, i) => {
          const top = i === stack.length - 1;
          const slot = SLOTS[Math.min(i, SLOTS.length - 1)];
          return (
            <div
              key={invite.id}
              className={`invite${closing === invite.id ? " anim-away" : ""}`}
              style={{ left: slot.x, top: slot.y, width: slot.w, zIndex: 5 + i }}
            >
              <div key={fresh === invite.id ? `${invite.id}-in` : invite.id} className={`invite-box${fresh === invite.id ? " anim-drop" : ""}${nudge === invite.id ? " anim-shake" : ""}`}>
                <div className="invite-head" style={{ background: TONE[invite.tone] }}>
                  <img src="/assets/ui/calendar_bell.webp" alt="" draggable={false} className="invite-bell" />
                  <span>Календарь Муляжа</span>
                </div>
                <div className="invite-title">{invite.title}</div>
                <div className="invite-sub">{invite.sub}</div>
              </div>
              <button
                type="button"
                className={`invite-x${top ? " invite-x-top" : ""}`}
                aria-label={top ? `Закрыть «${invite.title}»` : "Закрыто: сначала верхнее окно"}
                onClick={() => {
                  if (!top) {
                    // A grey cross never closes anything: the window just refuses.
                    setNudge(invite.id);
                    later(() => setNudge(null), 450);
                    return;
                  }
                  closeTop();
                }}
              >
                <CrossIcon size={22} />
              </button>
            </div>
          );
        })}
      </div>

      <SkippyHint text={hint} />
    </>
  );
}
