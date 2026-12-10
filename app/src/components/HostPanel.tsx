import { useEffect, useState } from "react";
import { X, SlidersHorizontal } from "lucide-react";
import type { GameState } from "../../shared/types";
import HostControls from "./HostControls";

export function HostPanelTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="host-fab" onClick={onOpen} aria-label="Пульт ведущего" title="Пульт ведущего (H)">
      <SlidersHorizontal size={16} strokeWidth={2.2} />
    </button>
  );
}

/** The host's remote as a drawer over the TV: opens from a quiet button in the bottom-left corner (or H). */
export default function HostPanel({
  state,
  muted,
  onToggleMute,
  open,
  onClose
}: {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  open: boolean;
  onClose: () => void;
}) {
  // Stay mounted while closing so the slide-out can play.
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = window.setTimeout(() => setMounted(false), 260);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {mounted && (
        <>
          <div className="host-scrim" onClick={onClose} style={{ opacity: open ? 1 : 0 }} />
          <aside className={`host-drawer ${open ? "panel-drawer-in" : "panel-drawer-out"}`} role="dialog" aria-label="Пульт ведущего">
            <div className="host-drawer-head">
              <h2>Пульт ведущего</h2>
              <button type="button" className="host-close" onClick={onClose} aria-label="Закрыть пульт">
                <X size={20} strokeWidth={2.4} />
              </button>
            </div>
            <HostControls state={state} muted={muted} onToggleMute={onToggleMute} />
            <a className="host-link" href="/control">
              Открыть пульт на отдельном экране →
            </a>
          </aside>
        </>
      )}
    </>
  );
}
