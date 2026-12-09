import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { RoundResult } from "../../../shared/types";
import { socket } from "../../lib/socket";
import { sfxFail, sfxPop, sfxSuccess, sfxWhoosh } from "../../lib/sfx";

export interface GameProps {
  p1Name: string;
  p2Name: string;
  /** Accusative («кого?») of the trapped colleagues' names */
  p1Acc: string;
  p2Acc: string;
  onResolve: (result: RoundResult) => void;
}

const INVITES = [
  { id: 1, title: "📞 Срочный дейлик в 18:59", sub: "Обсудить, нужен ли созвон", style: { top: "4%", left: "3%", "--rot": "-2deg" } as CSSProperties },
  { id: 2, title: "🔥 Быстрый вопрос (на 2 часа)", sub: "Организатор: Муляж", style: { top: "33%", left: "34%", "--rot": "1.6deg" } as CSSProperties },
  { id: 3, title: "📅 Созвон о том, нужен ли созвон", sub: "Повестка: созвон", style: { top: "60%", left: "5%", "--rot": "-1.2deg" } as CSSProperties },
  { id: 4, title: "🔁 Вечный синк без повестки", sub: "Повторяется: всегда", style: { top: "8%", left: "54%", "--rot": "2.4deg" } as CSSProperties },
  { id: 5, title: "📊 Дейлик про дейлик", sub: "Календарь: Муляж", style: { top: "58%", left: "48%", "--rot": "-3deg" } as CSSProperties }
];

// Jumps of the runaway button, as percentages of its own size (so they fit any phone width).
const JUMPS = ["translate(-60%, 20%)", "translate(-180%, -140%)", "translate(80%, -150%)", "translate(-30%, 170%)", "translate(-210%, 120%)", "translate(110%, 110%)", "translate(-100%, -60%)"];

/** Round 1 — «Атака Приглашений на Созвон»: catch the runaway blue [×] three times among fakes. */
export default function Round1Invites({ p1Name, p2Name, p1Acc, onResolve }: GameProps) {
  const [visible, setVisible] = useState(2);
  const [hits, setHits] = useState(0);
  const [spot, setSpot] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<number | null>(null);
  const [clearing, setClearing] = useState(false);
  const done = useRef(false);
  const hitsRef = useRef(0);
  const fakesRef = useRef(0);

  // The calendar keeps spawning invites until five windows crowd the screen.
  useEffect(() => {
    if (visible >= INVITES.length) return;
    const t = window.setTimeout(() => setVisible((v) => Math.min(INVITES.length, v + 1)), 2300);
    return () => window.clearTimeout(t);
  }, [visible]);

  const hitReal = () => {
    if (done.current) return;
    sfxPop();
    const next = hitsRef.current + 1;
    hitsRef.current = next;
    setHits(next);
    setNote(next === 1 ? "Есть! Он убегает — жми ещё!" : next === 2 ? "Ещё один! Последний раз!" : null);
    setSpot((s) => (s + 1 + Math.floor(Math.random() * (JUMPS.length - 1))) % JUMPS.length);
    socket.emit("round:progress", { r1Clicks: next, r1Fakes: fakesRef.current });
    if (next >= 3) {
      done.current = true;
      setClearing(true);
      sfxWhoosh();
      sfxSuccess();
      window.setTimeout(() => onResolve("success"), 420);
    }
  };

  const hitFake = (id: number) => {
    if (done.current) return;
    sfxFail();
    fakesRef.current += 1;
    socket.emit("round:progress", { r1Clicks: hitsRef.current, r1Fakes: fakesRef.current });
    setShakeId(id);
    setNote("Это фейковый серый крестик! Ищи СИНИЙ [×] «Отклонить все»!");
    window.setTimeout(() => setShakeId((cur) => (cur === id ? null : cur)), 420);
    window.setTimeout(() => setNote(null), 1700);
  };

  const betray = () => {
    if (done.current) return;
    done.current = true;
    sfxFail();
    onResolve("betrayal");
  };

  return (
    <div className="comic-card anim-pop" style={{ width: "100%", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ textAlign: "center", lineHeight: 1.2 }}>
        <div style={{ fontSize: 18, fontWeight: 1000, color: "#2563EB" }}>Поймай СИНИЙ [×] «Отклонить все созвоны»</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 8 }} aria-label={`Поймано ${hits} из 3`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className={i < hits ? "anim-pop-back" : undefined} style={{ width: 42, height: 42, borderRadius: 12, border: "3.5px solid var(--ink)", background: i < hits ? "#2563EB" : "#EFF6FF", color: i < hits ? "#fff" : "#CBD5E1", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 1000, lineHeight: 1 }}>
              ×
            </span>
          ))}
        </div>
      </div>

      <div style={{ position: "relative", height: 320, background: "#EFF6FF", border: "3.5px solid var(--ink)", borderRadius: 18, overflow: "hidden" }}>
        {INVITES.slice(0, visible).map((w) => (
          <div
            key={w.id}
            className={`anim-pop ${shakeId === w.id ? "anim-shake" : ""} ${clearing ? "anim-sucked" : ""}`}
            style={{
              position: "absolute",
              width: 182,
              padding: "8px 9px",
              background: "#fff",
              border: "3px solid var(--ink)",
              borderRadius: 14,
              boxShadow: "0 4px 0 var(--ink)",
              boxSizing: "border-box",
              rotate: "var(--rot)",
              zIndex: 1,
              ...w.style
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 1000, lineHeight: 1.15 }}>{w.title}</div>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B", marginTop: 2 }}>{w.sub}</div>
              </div>
              <button
                type="button"
                aria-label="Фейковый крестик"
                onClick={() => hitFake(w.id)}
                style={{ width: 36, height: 36, flex: "none", borderRadius: 9, background: "#CBD5E1", border: "3px solid var(--ink)", color: "#1E2430", fontSize: 22, fontWeight: 1000, lineHeight: 1, cursor: "pointer", padding: 0, fontFamily: "inherit" }}
              >
                ×
              </button>
            </div>
          </div>
        ))}

        {/* THE runaway blue close button */}
        {!clearing && (
          <button
            type="button"
            aria-label="Отклонить все созвоны"
            onClick={hitReal}
            className="comic-btn"
            style={{
              position: "absolute",
              left: "50%",
              top: "46%",
              width: 72,
              height: 72,
              padding: 0,
              borderRadius: 18,
              background: "#2563EB",
              color: "#fff",
              zIndex: 3,
              transform: JUMPS[spot],
              transition: "transform 200ms var(--ease-out)"
            }}
          >
            <span className="anim-jitter" style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", fontSize: 46, fontWeight: 1000, lineHeight: 1 }}>×</span>
          </button>
        )}
      </div>

      <div style={{ minHeight: 44, display: "grid", placeItems: "center", textAlign: "center", fontSize: 14, fontWeight: 900, color: "#DC2626", lineHeight: 1.2, padding: "0 6px" }}>
        {note ?? "Серые крестики — фейки. Синий [×] убегает после каждого нажатия!"}
      </div>

      <button type="button" className="comic-btn" onClick={betray} style={{ background: "#22C55E", color: "#fff", padding: "14px 12px", fontSize: 15, lineHeight: 1.2, minHeight: 60 }}>
        😈 ПРИНЯТЬ И ДОБАВИТЬ {p1Acc.toUpperCase()} В КОПИЮ
      </button>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#64748B", textAlign: "center" }}>Нажмёшь зелёную — пройдёшь дальше, но {p1Name} улетит в созвон до полуночи. {p2Name} и {p1Name} верят в тебя!</div>
    </div>
  );
}
