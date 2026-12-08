import React from "react";

interface CartoonStageProps {
  showLobbyActors?: boolean;
  showConfetti?: boolean;
}

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.6 + (i % 3) * 1.4) % 98}%`,
  color: ["#F59E0B", "#22C55E", "#3B82F6", "#EC4899", "#A855F7", "#EF4444"][i % 6],
  duration: `${3.2 + (i % 5) * 0.65}s`,
  delay: `-${(i * 0.45) % 4}s`,
  size: 12 + (i % 3) * 5
}));

// Lightweight overlay-only effects (confetti) — real illustrated v3 backgrounds stay untouched!
export default function CartoonStage({ showConfetti = false }: CartoonStageProps) {
  if (!showConfetti) return null;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 5 }}>
      {CONFETTI_PIECES.map((c) => (
        <div
          key={c.id}
          className="anim-confetti"
          style={{
            position: "absolute",
            top: 0,
            left: c.left,
            width: c.size,
            height: c.size * 0.6,
            background: c.color,
            border: "2px solid #1E2430",
            borderRadius: 3,
            animationDuration: c.duration,
            animationDelay: c.delay
          }}
        />
      ))}
    </div>
  );
}
