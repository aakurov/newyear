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

export default function CartoonStage({ showLobbyActors = true, showConfetti = false }: CartoonStageProps) {
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex: 0 }}>
      {/* Sky gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, #6EC6FF 0%, #B8E6FF 54%, #7BD467 54%, #5BB849 100%)"
        }}
      />

      {/* Drifting 2D thick-outlined clouds */}
      <svg
        className="anim-cloud-1"
        viewBox="0 0 200 90"
        style={{ position: "absolute", top: "7%", left: 0, width: 190, opacity: 0.96 }}
      >
        <path
          d="M 35 72 C 16 72, 10 54, 24 44 C 24 22, 52 12, 74 24 C 86 8, 122 10, 134 28 C 158 24, 182 40, 174 60 C 172 70, 160 72, 146 72 Z"
          fill="#FFFFFF"
          stroke="#1E2430"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </svg>

      <svg
        className="anim-cloud-2"
        viewBox="0 0 200 90"
        style={{ position: "absolute", top: "16%", left: 0, width: 145, opacity: 0.9 }}
      >
        <path
          d="M 35 72 C 16 72, 10 54, 24 44 C 24 22, 52 12, 74 24 C 86 8, 122 10, 134 28 C 158 24, 182 40, 174 60 C 172 70, 160 72, 146 72 Z"
          fill="#FFFDF7"
          stroke="#1E2430"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </svg>

      <svg
        className="anim-cloud-3"
        viewBox="0 0 200 90"
        style={{ position: "absolute", top: "4%", left: 0, width: 120, opacity: 0.85 }}
      >
        <path
          d="M 35 72 C 16 72, 10 54, 24 44 C 24 22, 52 12, 74 24 C 86 8, 122 10, 134 28 C 158 24, 182 40, 174 60 C 172 70, 160 72, 146 72 Z"
          fill="#FFFFFF"
          stroke="#1E2430"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </svg>

      {/* Main 2D Vector World Scenery (matching v3 concept: hills, office-castle, purple forest, yellow path, river + wooden bridge) */}
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        {/* Distant Hills */}
        <path d="M -40 530 Q 240 390, 560 490 T 1180 460 T 1650 510 L 1650 920 L -40 920 Z" fill="#89DC71" stroke="#1E2430" strokeWidth="5" />

        {/* Purple Forest on Upper Right */}
        <g transform="translate(1190, 150)">
          <rect x="45" y="180" width="32" height="190" fill="#7E57C2" stroke="#1E2430" strokeWidth="5" />
          <rect x="125" y="140" width="36" height="230" fill="#6A45B0" stroke="#1E2430" strokeWidth="5" />
          <rect x="215" y="170" width="32" height="200" fill="#7E57C2" stroke="#1E2430" strokeWidth="5" />
          <circle cx="62" cy="140" r="78" fill="#5CB85C" stroke="#1E2430" strokeWidth="5" />
          <circle cx="144" cy="105" r="88" fill="#4CA64C" stroke="#1E2430" strokeWidth="5" />
          <circle cx="235" cy="135" r="82" fill="#5CB85C" stroke="#1E2430" strokeWidth="5" />
        </g>

        {/* Office-Castle on the Center Hill */}
        <g transform="translate(825, 225)">
          {/* Towers */}
          <rect x="20" y="95" width="44" height="145" fill="#FDE6B8" stroke="#1E2430" strokeWidth="4.5" />
          <polygon points="12,95 42,42 72,95" fill="#F97316" stroke="#1E2430" strokeWidth="4.5" strokeLinejoin="round" />
          <rect x="176" y="95" width="44" height="145" fill="#FDE6B8" stroke="#1E2430" strokeWidth="4.5" />
          <polygon points="168,95 198,42 228,95" fill="#F97316" stroke="#1E2430" strokeWidth="4.5" strokeLinejoin="round" />
          {/* Main Keep */}
          <rect x="64" y="65" width="112" height="175" fill="#FFF3D6" stroke="#1E2430" strokeWidth="4.5" />
          <polygon points="56,65 120,12 184,65" fill="#3B82F6" stroke="#1E2430" strokeWidth="4.5" strokeLinejoin="round" />
          {/* Flag */}
          <line x1="120" y1="12" x2="120" y2="-22" stroke="#1E2430" strokeWidth="4" />
          <polygon points="120,-22 152,-12 120,-2" fill="#EF4444" stroke="#1E2430" strokeWidth="3.5" />
          {/* Windows & Door */}
          <rect x="92" y="96" width="56" height="44" rx="4" fill="#93C5FD" stroke="#1E2430" strokeWidth="4" />
          <line x1="120" y1="96" x2="120" y2="140" stroke="#1E2430" strokeWidth="3.5" />
          <line x1="92" y1="118" x2="148" y2="118" stroke="#1E2430" strokeWidth="3.5" />
          <path d="M 98 240 L 98 184 C 98 166, 142 166, 142 184 L 142 240 Z" fill="#B47B48" stroke="#1E2430" strokeWidth="4.5" />
        </g>

        {/* Midground Meadow */}
        <path d="M -40 560 Q 420 470, 880 540 T 1650 530 L 1650 920 L -40 920 Z" fill="#70C95B" stroke="#1E2430" strokeWidth="5" />

        {/* Blue River */}
        <path
          d="M 520 520 C 740 535, 920 570, 1080 650 C 1220 720, 1340 810, 1440 920 L 1160 920 C 1070 800, 960 700, 800 630 C 660 570, 560 550, 480 532 Z"
          fill="#5BC0F8"
          stroke="#1E2430"
          strokeWidth="5"
        />
        {/* Water shimmer lines */}
        <path d="M 990 675 Q 1030 685, 1065 710" fill="none" stroke="#E0F5FF" strokeWidth="5" strokeLinecap="round" />
        <path d="M 1140 765 Q 1180 785, 1210 815" fill="none" stroke="#E0F5FF" strokeWidth="5" strokeLinecap="round" />

        {/* Winding Yellow Adventure Path */}
        <path
          d="M 945 465 C 940 505, 860 515, 885 555 C 915 600, 995 615, 940 660 C 860 725, 580 725, 420 920 L 210 920 C 370 725, 650 675, 790 635 C 875 610, 845 570, 840 535 C 835 500, 910 490, 918 465 Z"
          fill="#FDE073"
          stroke="#1E2430"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* Wooden Bridge over the River */}
        <g transform="translate(815, 570)">
          <path d="M 0 58 Q 105 16, 215 48 L 222 86 Q 110 52, 8 95 Z" fill="#C48247" stroke="#1E2430" strokeWidth="4.5" strokeLinejoin="round" />
          <path d="M 16 54 Q 108 18, 206 46" fill="none" stroke="#1E2430" strokeWidth="4" />
          {/* Bridge posts & rail */}
          <rect x="8" y="16" width="14" height="58" rx="3" fill="#A66530" stroke="#1E2430" strokeWidth="4" />
          <rect x="102" y="-6" width="14" height="54" rx="3" fill="#A66530" stroke="#1E2430" strokeWidth="4" />
          <rect x="196" y="12" width="14" height="54" rx="3" fill="#A66530" stroke="#1E2430" strokeWidth="4" />
          <path d="M 15 24 Q 109 -6, 204 20" fill="none" stroke="#D99B58" strokeWidth="11" strokeLinecap="round" />
          <path d="M 15 24 Q 109 -6, 204 20" fill="none" stroke="#1E2430" strokeWidth="4" strokeLinecap="round" />
        </g>

        {/* Floating Paper Forms & Red Office Stamp on the River */}
        <g className="anim-paper-1" transform="translate(960, 645)">
          <rect x="0" y="0" width="38" height="46" rx="4" fill="#FFFFFF" stroke="#1E2430" strokeWidth="3.5" />
          <line x1="8" y1="13" x2="30" y2="13" stroke="#94A3B8" strokeWidth="3" />
          <line x1="8" y1="23" x2="28" y2="23" stroke="#94A3B8" strokeWidth="3" />
          <line x1="8" y1="33" x2="22" y2="33" stroke="#94A3B8" strokeWidth="3" />
        </g>
        <g className="anim-paper-2" transform="translate(1070, 710)">
          <rect x="0" y="0" width="36" height="44" rx="4" fill="#FFFDF7" stroke="#1E2430" strokeWidth="3.5" />
          <line x1="7" y1="12" x2="28" y2="12" stroke="#94A3B8" strokeWidth="3" />
          <line x1="7" y1="22" x2="26" y2="22" stroke="#94A3B8" strokeWidth="3" />
        </g>
        <g className="anim-stamp" transform="translate(1110, 620)">
          <rect x="0" y="24" width="44" height="14" rx="4" fill="#EF4444" stroke="#1E2430" strokeWidth="3.5" />
          <path d="M 15 24 L 18 6 C 18 0, 26 0, 26 6 L 29 24 Z" fill="#B91C1C" stroke="#1E2430" strokeWidth="3.5" />
        </g>
      </svg>

      {/* LIVE ANIMATED LOBBY ACTORS: Nikita on the path + Mr. Mulyazh popping out of the bushes! */}
      {showLobbyActors && (
        <>
          {/* Back bush behind Mulyazh */}
          <svg
            viewBox="0 0 360 360"
            style={{ position: "absolute", bottom: "11%", left: "-3%", width: "26vw", maxWidth: 370, zIndex: 1 }}
          >
            <path
              d="M 10 340 C -10 210, 40 90, 140 80 C 210 60, 310 110, 325 215 C 345 270, 310 340, 240 345 Z"
              fill="#3F9E3C"
              stroke="#1E2430"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </svg>

          {/* Animated Mr. Mulyazh literally peeking/jumping out of the bushes waving stolen FGIS TP folder! */}
          <div
            className="anim-bush-peek"
            style={{
              position: "absolute",
              bottom: "15%",
              left: "5%",
              zIndex: 2
            }}
          >
            <img
              src="/assets/anim/mulyazh_steal.webp"
              alt="Мистер Муляж"
              style={{
                height: "44vh",
                maxHeight: 380,
                width: "auto",
                objectFit: "contain",
                filter: "drop-shadow(0 8px 0 rgba(30,36,48,0.22))"
              }}
            />
          </div>

          {/* Front bush covering Mulyazh's lower legs so he genuinely pops out of foliage! */}
          <svg
            viewBox="0 0 360 210"
            style={{ position: "absolute", bottom: "8%", left: "-4%", width: "25vw", maxWidth: 350, zIndex: 3 }}
          >
            <path
              d="M 0 205 C 5 110, 65 45, 145 55 C 195 25, 280 55, 305 125 C 335 155, 320 205, 260 205 Z"
              fill="#55B848"
              stroke="#1E2430"
              strokeWidth="6"
              strokeLinejoin="round"
            />
          </svg>

          {/* Live Animated Nikita standing on the yellow adventure path! */}
          <div
            style={{
              position: "absolute",
              bottom: "14%",
              left: "30%",
              zIndex: 2,
              display: "flex",
              flexDirection: "column",
              alignItems: "center"
            }}
          >
            <img
              src="/assets/anim/nikita_idle.webp"
              alt="Никита"
              style={{
                height: "46vh",
                maxHeight: 400,
                width: "auto",
                objectFit: "contain",
                filter: "drop-shadow(0 10px 0 rgba(30,36,48,0.22))"
              }}
            />
          </div>
        </>
      )}

      {/* Falling Cartoon Confetti (Finale) */}
      {showConfetti && (
        <div style={{ position: "absolute", inset: 0, zIndex: 5, overflow: "hidden" }}>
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
      )}
    </div>
  );
}
