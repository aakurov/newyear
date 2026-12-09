import { useEffect, useRef, useState } from "react";
import type { RoundResult } from "../../../shared/types";
import { socket } from "../../lib/socket";
import { sfxFail, sfxSuccess, sfxWhoosh } from "../../lib/sfx";
import type { GameProps } from "./Round1Invites";

/** 26 absurd clauses of «Регламент ИБ ФГИС ТП», том 47, ред. 12.4. */
const CLAUSES = [
  "п. 1.1. Сотрудник обязан проверять наличие актов ФГИС ТП под подушкой перед сном.",
  "п. 1.7. Каждый сотрудник имеет право на один выходной между вторым и третьим дейликом.",
  "п. 2.4. Запрещено смотреть на экран монитора без антибликового бейджа {ГОСТ ОН}.",
  "п. 3.8. Пароль должен содержать 14 символов, фазу Луны и имя кота системного администратора.",
  "п. 4.12. При обнаружении Мистера Муляжа немедленно громко крикнуть «МУЛЯЖ, НЕ ДЕПЛОЙ!».",
  "п. 4.12.1. Если Муляж уже в мастере — крикнуть дважды и приложить подорожник.",
  "п. 5.0. Белую чайную чашку Макса разрешено хранить только в сейфе 1-го класса защиты.",
  "п. 6.6. Любой созвон длиннее 5 минут автоматически переводится в категорию «Вечный дейлик».",
  "п. 7.3. Деплой в пятницу после 17:00 приравнивается к добровольному уходу на удалёнку.",
  "п. 8.9. Запрещено писать в чат «у меня локально всё работает» без нотариальной доверенности.",
  "п. 9.1. Янтарные очки Дениса сертифицированы как средство защиты от выгорания.",
  "п. 10.5. Все правки шрифтов согласовываются в трёх экземплярах синей ручкой.",
  "п. 10.5.2. Красная ручка допускается только для подписи за коллегу (см. том 48).",
  "п. 11.2. Если сервер упал, сначала приложите подорожник, затем костыль, и только потом перезагрузите.",
  "п. 12.8. Файл «Акт_финал_финал_ТОЧНО.docx» признан объектом культурного наследия.",
  "п. 13.4. Костыль в проде подлежит регистрации по месту жительства.",
  "п. 14.3. Наушник Андрея обеспечивает защищённый VPN-канал с руководством.",
  "п. 15.9. Запрещено ставить задачи в трекере без смайлика, иначе задача не приоритетная.",
  "п. 16.0. Сотрудник, дочитавший до этого пункта, официально не является нейросетью.",
  "п. 17.5. Кофе держать не ближе 1,5 метра от клавиатуры и не дальше 1,5 метра от сотрудника.",
  "п. 19.7. Мистер Муляж занесён в чёрный список за футболку с надписью «НЕ ПО ГОСТУ!».",
  "п. 19.8. Пароль меняется каждый вторник в полнолуние. Если вторник не в полнолуние — не меняется.",
  "п. 24.4. При попытке закрыть окно календаря крестик имеет законное право убежать.",
  "п. 27.2. Скроллить регламент колёсиком — нельзя. Только пальцем, с уважением.",
  "п. 31.1. Ошибка 418 «Я чайник» является штатным режимом работы в период сдачи актов.",
  "п. 38.6. До конца регламента осталось совсем чуть-чуть — не сдавайся!",
  "п. 42.0. Поздравляем! Вы почти добрались до заветной кнопки согласования.",
  "п. 47.99. ФИНАЛЬНЫЙ ПУНКТ: Нажимай кнопку ниже и забирай подписанные акты ФГИС ТП!"
];

/** Clause indexes that hide the red footnote traps. */
const TRAPS = new Set([4, 10, 16]);

interface Props extends GameProps {
  fillsScreen: boolean;
}

/** Round 4 — scroll race through the ИБ regulation with three footnote traps. */
export default function Round4Docs({ p1Acc, fillsScreen, onResolve }: Props) {
  const scroller = useRef<HTMLDivElement | null>(null);
  const [pct, setPct] = useState(0);
  const [traps, setTraps] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const done = useRef(false);
  const lastEmit = useRef(0);

  const report = (value: number, trapCount: number, force = false) => {
    const now = performance.now();
    if (!force && now - lastEmit.current < 140) return;
    lastEmit.current = now;
    socket.emit("round:progress", { r4ScrollPct: value, r4Traps: trapCount });
  };

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const value = max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100;
    setPct(value);
    report(value, traps);
  };

  // Some browsers restore a stale scroll position — always start from page one.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, []);

  const hitTrap = () => {
    if (done.current) return;
    sfxWhoosh();
    sfxFail();
    const count = traps + 1;
    setTraps(count);
    setNote("🚨 Задел сноску «См. Приложение №88»! Откинуло вверх!");
    const el = scroller.current;
    if (el) el.scrollTop = Math.max(0, el.scrollTop - Math.max(520, el.scrollHeight * 0.42));
    const value = el && el.scrollHeight - el.clientHeight > 0 ? Math.round((el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100) : 0;
    setPct(Math.max(0, value));
    report(Math.max(0, value), count, true);
    window.setTimeout(() => setNote(null), 2000);
  };

  const win = () => {
    if (done.current) return;
    done.current = true;
    sfxSuccess();
    report(100, traps, true);
    onResolve("success");
  };

  const betray = () => {
    if (done.current) return;
    done.current = true;
    sfxFail();
    onResolve("betrayal");
  };

  return (
    <div
      className="comic-card anim-pop"
      style={{
        width: "100%",
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        ...(fillsScreen ? { height: "100%", flex: "1 1 auto", minHeight: 0 } : {})
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 1000, lineHeight: 1.15 }}>📜 Регламент ИБ ФГИС ТП</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#64748B" }}>том 47, ред. 12.4 • {CLAUSES.length} пунктов</div>
        </div>
        <div style={{ flex: "none", display: "flex", alignItems: "center", gap: 6, background: "#DCFCE7", border: "3px solid var(--ink)", borderRadius: 999, padding: "4px 14px", fontSize: 18, fontWeight: 1000, fontVariantNumeric: "tabular-nums" }}>
          {pct}%
        </div>
      </div>

      <div role="status" style={{ minHeight: 34, display: "grid", placeItems: "center", textAlign: "center", fontSize: 13, fontWeight: 900, color: "#DC2626", lineHeight: 1.2 }}>
        {note ?? "Доскролль до самого низа. Красные сноски — ловушки: откидывают наверх!"}
      </div>

      <div
        ref={scroller}
        onScroll={onScroll}
        className="anim-shake"
        style={{
          flex: "1 1 auto",
          minHeight: fillsScreen ? 0 : 300,
          maxHeight: fillsScreen ? undefined : 420,
          overflowY: "auto",
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "contain",
          background: "#fff",
          border: "3.5px solid var(--ink)",
          borderRadius: 16,
          padding: 14,
          display: "flex",
          flexDirection: "column",
          gap: 12
        }}
      >
        <div style={{ textAlign: "center", borderBottom: "3px double var(--ink)", paddingBottom: 10 }}>
          <div style={{ fontSize: 17, fontWeight: 1000 }}>РЕГЛАМЕНТ ИНФОРМАЦИОННОЙ БЕЗОПАСНОСТИ</div>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#64748B" }}>ФГИС ТП • Том 47 • Утверждён самим собой</div>
        </div>
        {CLAUSES.map((text, idx) => (
          <div key={idx} style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.4, borderBottom: "1px dashed #CBD5E1", paddingBottom: 10 }}>
            {text}
            {TRAPS.has(idx) && (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  onClick={hitTrap}
                  style={{
                    background: "#FEE2E2",
                    color: "#DC2626",
                    border: "3px solid #DC2626",
                    borderRadius: 10,
                    padding: "9px 12px",
                    minHeight: 44,
                    fontSize: 13,
                    fontWeight: 1000,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    boxShadow: "0 3px 0 #DC2626"
                  }}
                >
                  📎 См. Приложение №88
                </button>
              </div>
            )}
          </div>
        ))}
        <button type="button" className="comic-btn" onClick={win} style={{ background: "#22C55E", color: "#fff", padding: "16px", fontSize: 17, lineHeight: 1.15, marginTop: 6, marginBottom: 4 }}>
          🏆 ПРОЧИТАЛ И ЗАБИРАЮ АКТЫ!
        </button>
      </div>

      <button type="button" className="comic-btn" onClick={betray} style={{ flex: "none", background: "#EA580C", color: "#fff", padding: "13px 12px", fontSize: 14, lineHeight: 1.2, minHeight: 56 }}>
        😈 Подписать не читая за {p1Acc} (слить в ИБ)
      </button>
    </div>
  );
}
