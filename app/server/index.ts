import express from "express";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import QRCode from "qrcode";
import { CHARACTERS, ROUNDS } from "../shared/roster.js";
import type {
  AwardItem,
  CharacterId,
  FinaleInfo,
  GameState,
  LiveReaction,
  OutcomeInfo,
  PlayerState,
  RoundId,
  RoundLiveProgress
} from "../shared/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function getLanIp(): string {
  const nets = os.networkInterfaces();
  const candidates: { name: string; address: string; score: number }[] = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        let score = 0;
        if (net.address.startsWith("192.168.")) score += 100;
        if (/wi-fi|wifi|wireless|беспровод/i.test(name)) score += 50;
        if (/vethernet|wsl|docker|vpn|tun|tap/i.test(name)) score -= 100;
        candidates.push({ name, address: net.address, score });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || "localhost";
}

const envPublicUrl =
  process.env.PUBLIC_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "");

const defaultJoinUrl = envPublicUrl
  ? `${envPublicUrl.replace(/\/$/, "")}/play`
  : `http://${getLanIp()}:${PORT}/play`;

const app = express();
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// Serve built client in production mode
const distDir = path.resolve(__dirname, "../dist");
app.use(express.static(distDir));
app.use("/assets", express.static(path.resolve(__dirname, "../public/assets")));

function freshLiveProgress(): RoundLiveProgress {
  return { r1Clicks: 0, r2SelectedCount: 0, r3Value: 0, r4ScrollPct: 0 };
}

const state: GameState = {
  phase: "lobby",
  paused: false,
  currentRound: null,
  roundMeta: null,
  deciderId: null,
  target1Id: null,
  target2Id: null,
  timerLeft: 0,
  timerTotal: 0,
  introStep: 0,
  players: [],
  reactions: [],
  liveProgress: freshLiveProgress(),
  lastOutcome: null,
  finale: null,
  joinUrl: defaultJoinUrl
};

const socketToPlayer = new Map<string, string>();
let tickInterval: NodeJS.Timeout | null = null;
let autoAdvanceTimeout: NodeJS.Timeout | null = null;

function clearTimers() {
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
  if (autoAdvanceTimeout) {
    clearTimeout(autoAdvanceTimeout);
    autoAdvanceTimeout = null;
  }
}

function broadcastState() {
  // Prune old reactions (> 5s)
  const now = Date.now();
  state.reactions = state.reactions.filter((r) => now - r.createdAt < 5000);
  io.emit("state", state);
}

function getPlayer(playerId: string | null): PlayerState | undefined {
  if (!playerId) return undefined;
  return state.players.find((p) => p.playerId === playerId);
}

function getAlivePlayers(): PlayerState[] {
  return state.players.filter((p) => p.alive);
}

function pickRoundRoles(roundId: RoundId) {
  const alive = getAlivePlayers();
  if (alive.length === 0) return;

  // Prefer someone who hasn't been decider yet, and prefer real humans over bots!
  const humanPool = alive.filter((p) => !p.isBot && !p.wasDecider);
  const humanFallback = alive.filter((p) => !p.isBot);
  const anyUnpicked = alive.filter((p) => !p.wasDecider);
  const pool =
    humanPool.length > 0
      ? humanPool
      : anyUnpicked.length > 0
        ? anyUnpicked
        : humanFallback.length > 0
          ? humanFallback
          : alive;

  const decider = pool[Math.floor(Math.random() * pool.length)];
  decider.wasDecider = true;
  state.deciderId = decider.playerId;

  const others = alive.filter((p) => p.playerId !== decider.playerId);
  const shuffled = [...others].sort(() => Math.random() - 0.5);
  state.target1Id = shuffled[0]?.playerId ?? decider.playerId;
  state.target2Id = shuffled[1]?.playerId ?? shuffled[0]?.playerId ?? decider.playerId;
}

function startMapTransition(nextRound: RoundId) {
  clearTimers();
  state.phase = "map";
  state.currentRound = nextRound;
  state.roundMeta = ROUNDS[nextRound];
  state.lastOutcome = null;
  broadcastState();

  autoAdvanceTimeout = setTimeout(() => {
    if (state.phase === "map" && state.currentRound === nextRound) {
      startRound(nextRound);
    }
  }, 3500);
}

function startRound(roundId: RoundId) {
  clearTimers();
  const meta = ROUNDS[roundId];
  state.phase = "round";
  state.paused = false;
  state.currentRound = roundId;
  state.roundMeta = meta;
  state.timerTotal = meta.durationSec;
  state.timerLeft = meta.durationSec;
  state.liveProgress = freshLiveProgress();
  pickRoundRoles(roundId);
  broadcastState();

  // If decider is a bot, auto-play after 4 seconds
  const decider = getPlayer(state.deciderId);
  if (decider?.isBot) {
    autoAdvanceTimeout = setTimeout(() => {
      if (state.phase === "round" && state.currentRound === roundId) {
        resolveRound(Math.random() > 0.35 ? "success" : "betrayal");
      }
    }, 4500);
  }

  tickInterval = setInterval(() => {
    if (state.paused || state.phase !== "round") return;
    state.timerLeft -= 1;
    if (state.timerLeft <= 0) {
      state.timerLeft = 0;
      resolveRound("fail");
    } else {
      broadcastState();
    }
  }, 1000);
}

function resolveRound(result: "success" | "fail" | "betrayal") {
  if (state.phase !== "round" || !state.currentRound) return;
  clearTimers();

  const roundId = state.currentRound;
  const decider = getPlayer(state.deciderId);
  const p1 = getPlayer(state.target1Id);
  const p2 = getPlayer(state.target2Id);

  let eliminated: PlayerState | undefined;
  let headline = "";
  let description = "";

  const dName = decider?.shortName ?? "Герой";
  const p1Name = p1?.shortName ?? "Коллега";
  const p2Name = p2?.shortName ?? p1Name;

  if (result === "success") {
    if (decider) decider.stats.savedCount += 1;
    if (roundId === 1) {
      headline = "ВСЕ СОЗВОНЫ ОТКЛОНЕНЫ!";
      description = `${dName} поймал убегающий синий крестик! ${p1Name} и ${p2Name} вырвались из календаря!`;
    } else if (roundId === 2) {
      headline = "ВЫ ТОЧНО НЕ НЕЙРОСЕТЬ!";
      description = `${dName} взломал капчу ФГИС ТП — весь прод держится на костылях, и команда идёт дальше!`;
    } else if (roundId === 3) {
      headline = "СТАБИЛЬНОСТЬ 13 — БАЗА СПАСЕНА!";
      description = `${dName} остановил DROP DATABASE в последнюю секунду! Вперёд к логову Муляжа!`;
    } else {
      headline = "РЕГЛАМЕНТ ИБ ДОСКРОЛЛЕН!";
      description = `${dName} долетел до конца 47-го тома и выхватил акты прямо из рук Мистера Муляжа!`;
    }
  } else if (result === "betrayal") {
    if (decider) decider.stats.betrayedCount += 1;
    eliminated = p1 && p1.alive ? p1 : p2;
    if (eliminated) {
      eliminated.alive = false;
      eliminated.eliminatedInRound = roundId;
      if (roundId === 1) {
        eliminated.eliminatedReason = "Улетел в срочный созвон до полуночи";
        headline = `${eliminated.shortName} ДОБАВЛЕН В КОПИЮ!`;
        description = `${dName} принял приглашение ради команды — ${eliminated.shortName} теперь на бесконечном дейлике!`;
      } else if (roundId === 2) {
        eliminated.eliminatedReason = "Забанен как нейросеть (код 418)";
        headline = `${eliminated.shortName} — ОФИЦИАЛЬНО РОБОТ!`;
        description = `${dName} подставил коллегу вместо капчи. ${eliminated.shortName} уходит в карантин ботов!`;
      } else if (roundId === 3) {
        eliminated.eliminatedReason = "Попал под пятничный деплой";
        headline = "ДЕПЛОЙ В ПЯТНИЦУ!";
        description = `${dName} нажал красную кнопку — прод рухнул прямо на ${eliminated.shortName}, зато дверь открыта!`;
      } else {
        eliminated.eliminatedReason = "Уведён отделом ИБ на инструктаж";
        headline = `ПОДПИСАНО ЗА ${eliminated.shortName.toUpperCase()}!`;
        description = `${dName} схитрил в самом финале — отдел ИБ уводит ${eliminated.shortName}, а акты наши!`;
      }
    }
  } else {
    // fail (timeout or mistake)
    if (roundId === 4) {
      eliminated = decider && decider.alive ? decider : p2;
    } else {
      eliminated = p2 && p2.alive ? p2 : p1;
    }
    if (eliminated) {
      eliminated.alive = false;
      eliminated.eliminatedInRound = roundId;
      if (roundId === 1) {
        eliminated.eliminatedReason = "Засосало в синк без повестки";
        headline = "ВРЕМЯ ВЫШЛО — СОЗВОН НАЧАЛСЯ!";
        description = `Окна календаря победили! ${eliminated.shortName} проваливается в вечный созвон на удалёнке!`;
      } else if (roundId === 2) {
        eliminated.eliminatedReason = "Ошибка 418: Я чайник";
        headline = "КАПЧА ПРОВАЛЕНА (КОД 418)!";
        description = `Система посчитала команду ботами — ${eliminated.shortName} отправлен в бан на удалёнку!`;
      } else if (roundId === 3) {
        eliminated.eliminatedReason = "Улетел в бэкап (DROP DATABASE)";
        headline = "DROP DATABASE СРАБОТАЛ!";
        description = `Люк открылся! ${eliminated.shortName} улетает в ночной бэкап, остальные бегут дальше!`;
      } else {
        eliminated.eliminatedReason = "Завис на 47-м томе ИБ";
        headline = "РЕГЛАМЕНТ ИБ СЛИШКОМ ДЛИННЫЙ!";
        description = `Отдел ИБ забирает ${eliminated.shortName} на повторный инструктаж, но остальные успевают выхватить акты!`;
      }
    }
  }

  const outcome: OutcomeInfo = {
    roundId,
    type: result,
    headline,
    description,
    eliminatedPlayerId: eliminated?.playerId ?? null,
    eliminatedPlayerName: eliminated?.shortName ?? null,
    deciderName: dName
  };

  state.lastOutcome = outcome;
  state.phase = "outcome";
  broadcastState();

  autoAdvanceTimeout = setTimeout(() => {
    if (state.phase !== "outcome") return;
    advanceAfterOutcome();
  }, 6000);
}

function advanceAfterOutcome() {
  clearTimers();
  const current = state.currentRound ?? 1;
  const alive = getAlivePlayers();
  if (current >= 4 || alive.length <= 1) {
    finishGame();
  } else {
    startMapTransition((current + 1) as RoundId);
  }
}

function finishGame() {
  clearTimers();
  const survivors = getAlivePlayers();
  const lastType = state.lastOutcome?.type ?? "success";

  let ending: FinaleInfo["ending"] = "perfect";
  let headline = "ГОСТ И ИБ ТОРЖЕСТВУЮТ! АКТЫ СПАСЕНЫ!";
  let description =
    "Мистер Муляж повержен и отправлен читать ГОСТы! Подписанные акты ФГИС ТП возвращены команде!";

  if (lastType === "betrayal") {
    ending = "betrayal";
    headline = "ПОБЕДА ЛЮБОЙ ЦЕНОЙ!";
    description =
      "Акты ФГИС ТП вырваны у Мистера Муляжа… пусть и ценой пары коллег, сосланных в отдел ИБ!";
  } else if (lastType === "fail" || survivors.length === 0) {
    ending = "chaotic";
    headline = "АКТЫ СПАСЕНЫ ПО КОПИИ В EXCEL!";
    description =
      "Было горячо, но команда дожала ФГИС ТП! Мистер Муляж в панике бежит с корпоратива!";
  }

  const awards: AwardItem[] = [];
  if (state.players.length > 0) {
    const topSaver = [...state.players].sort((a, b) => b.stats.savedCount - a.stats.savedCount)[0];
    if (topSaver && topSaver.stats.savedCount > 0) {
      awards.push({
        title: "Повелитель костылей",
        emoji: "🏆",
        winnerName: topSaver.name,
        winnerPhoto: topSaver.photoUrl,
        reason: `Честно победил бесячий UX (${topSaver.stats.savedCount} раз)`
      });
    }

    const topBetrayer = [...state.players].sort(
      (a, b) => b.stats.betrayedCount - a.stats.betrayedCount
    )[0];
    if (topBetrayer && topBetrayer.stats.betrayedCount > 0) {
      awards.push({
        title: "Деплой в пятницу",
        emoji: "😈",
        winnerName: topBetrayer.name,
        winnerPhoto: topBetrayer.photoUrl,
        reason: `Не дрогнул и слил коллегу (${topBetrayer.stats.betrayedCount} раз)`
      });
    }

    const firstOut = [...state.players]
      .filter((p) => !p.alive && p.eliminatedInRound !== null)
      .sort((a, b) => (a.eliminatedInRound ?? 99) - (b.eliminatedInRound ?? 99))[0];
    if (firstOut) {
      awards.push({
        title: "Первая жертва прода",
        emoji: "🤖",
        winnerName: firstOut.name,
        winnerPhoto: firstOut.photoUrl,
        reason: firstOut.eliminatedReason || "Ушёл на удалёнку первым"
      });
    }

    const topShouter = [...state.players].sort(
      (a, b) => b.stats.shoutsCount - a.stats.shoutsCount
    )[0];
    if (topShouter && topShouter.stats.shoutsCount > 0) {
      awards.push({
        title: "Диванный тимлид",
        emoji: "📢",
        winnerName: topShouter.name,
        winnerPhoto: topShouter.photoUrl,
        reason: `Накидал ${topShouter.stats.shoutsCount} ценных советов с телефона`
      });
    }
  }

  state.finale = {
    ending,
    headline,
    description,
    survivors,
    awards
  };
  state.phase = "finale";
  broadcastState();
}

function resetGame(keepPlayers = true) {
  clearTimers();
  state.phase = "lobby";
  state.paused = false;
  state.currentRound = null;
  state.roundMeta = null;
  state.deciderId = null;
  state.target1Id = null;
  state.target2Id = null;
  state.timerLeft = 0;
  state.timerTotal = 0;
  state.introStep = 0;
  state.reactions = [];
  state.liveProgress = freshLiveProgress();
  state.lastOutcome = null;
  state.finale = null;

  if (keepPlayers) {
    state.players = state.players.map((p) => ({
      ...p,
      alive: true,
      eliminatedInRound: null,
      eliminatedReason: null,
      wasDecider: false,
      stats: { savedCount: 0, betrayedCount: 0, shoutsCount: 0 }
    }));
  } else {
    state.players = [];
    socketToPlayer.clear();
  }
  broadcastState();
}

// API: QR code generator (auto-uses deployed HTTPS host if no custom URL set)
app.get("/api/qr", async (req, res) => {
  const hostHeader = req.get("host") || "";
  const proto = req.get("x-forwarded-proto") || req.protocol || "http";
  const isLocalHost = /^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(hostHeader);

  let url =
    typeof req.query.url === "string" && req.query.url.trim()
      ? req.query.url.trim()
      : state.joinUrl;

  if (!isLocalHost && hostHeader && /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(url)) {
    url = `${proto}://${hostHeader}/play`;
    state.joinUrl = url;
  }

  try {
    const dataUrl = await QRCode.toDataURL(url, {
      width: 420,
      margin: 2,
      color: { dark: "#1E2430", light: "#FFFFFF" }
    });
    res.json({ url, dataUrl });
  } catch {
    res.status(500).json({ error: "QR generation failed" });
  }
});

// Socket.IO handlers
io.on("connection", (socket) => {
  socket.emit("state", state);

  // Player joins or reconnects
  socket.on(
    "player:join",
    (
      payload: { playerId: string; characterId: CharacterId },
      ack?: (resp: { ok: boolean; error?: string; player?: PlayerState }) => void
    ) => {
      const charDef = CHARACTERS.find((c) => c.id === payload.characterId);
      if (!charDef) {
        ack?.({ ok: false, error: "Персонаж не найден" });
        return;
      }

      // Check if playerId already exists (reconnect!)
      const existingById = state.players.find((p) => p.playerId === payload.playerId);
      if (existingById) {
        existingById.connected = true;
        socketToPlayer.set(socket.id, existingById.playerId);
        broadcastState();
        ack?.({ ok: true, player: existingById });
        return;
      }

      // Check if character is already taken by another player
      const taken = state.players.find((p) => p.characterId === payload.characterId);
      if (taken) {
        if (taken.isBot || !taken.connected) {
          // Take over disconnected/bot slot!
          taken.playerId = payload.playerId;
          taken.connected = true;
          taken.isBot = false;
          socketToPlayer.set(socket.id, taken.playerId);
          broadcastState();
          ack?.({ ok: true, player: taken });
          return;
        }
        ack?.({ ok: false, error: `${charDef.shortName} уже занят!` });
        return;
      }

      const newPlayer: PlayerState = {
        playerId: payload.playerId,
        characterId: charDef.id,
        name: charDef.name,
        shortName: charDef.shortName,
        photoUrl: charDef.photoUrl,
        accent: charDef.accent,
        alive: true,
        connected: true,
        isBot: false,
        eliminatedInRound: null,
        eliminatedReason: null,
        wasDecider: false,
        stats: { savedCount: 0, betrayedCount: 0, shoutsCount: 0 }
      };
      state.players.push(newPlayer);
      socketToPlayer.set(socket.id, newPlayer.playerId);
      broadcastState();
      ack?.({ ok: true, player: newPlayer });
    }
  );

  // Auto-reconnect by saved playerId
  socket.on("player:reconnect", (payload: { playerId: string }, ack?: (resp: { ok: boolean; player?: PlayerState }) => void) => {
    const existing = state.players.find((p) => p.playerId === payload.playerId);
    if (existing) {
      existing.connected = true;
      socketToPlayer.set(socket.id, existing.playerId);
      broadcastState();
      ack?.({ ok: true, player: existing });
    } else {
      ack?.({ ok: false });
    }
  });

  // Live progress updates from decider so Host TV animates in real time!
  socket.on("round:progress", (patch: Partial<RoundLiveProgress>) => {
    const pid = socketToPlayer.get(socket.id);
    if (state.phase !== "round" || pid !== state.deciderId) return;
    state.liveProgress = { ...state.liveProgress, ...patch };
    broadcastState();
  });

  // Decider submits round result
  socket.on("round:resolve", (payload: { result: "success" | "fail" | "betrayal" }) => {
    const pid = socketToPlayer.get(socket.id);
    if (state.phase !== "round" || pid !== state.deciderId) return;
    resolveRound(payload.result);
  });

  // Audience / eliminated player shouts onto big screen!
  socket.on("player:shout", (payload: { text: string }) => {
    const pid = socketToPlayer.get(socket.id);
    const player = getPlayer(pid ?? null);
    if (!player) return;
    const cleanText = String(payload.text || "").slice(0, 40).trim();
    if (!cleanText) return;

    player.stats.shoutsCount += 1;
    const reaction: LiveReaction = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderName: player.shortName,
      senderPhoto: player.photoUrl,
      text: cleanText,
      xPercent: 12 + Math.floor(Math.random() * 72),
      createdAt: Date.now()
    };
    state.reactions.push(reaction);
    if (state.reactions.length > 10) state.reactions.shift();
    broadcastState();
  });

  // HOST CONTROLS (restaurant safety!)
  socket.on("host:setJoinUrl", (url: string) => {
    if (typeof url === "string" && url.trim()) {
      state.joinUrl = url.trim();
      broadcastState();
    }
  });

  socket.on("host:addBots", () => {
    if (state.phase !== "lobby") return;
    const takenIds = new Set(state.players.map((p) => p.characterId));
    for (const charDef of CHARACTERS) {
      if (state.players.length >= 6) break;
      if (takenIds.has(charDef.id)) continue;
      state.players.push({
        playerId: `bot-${charDef.id}`,
        characterId: charDef.id,
        name: charDef.name,
        shortName: charDef.shortName,
        photoUrl: charDef.photoUrl,
        accent: charDef.accent,
        alive: true,
        connected: true,
        isBot: true,
        eliminatedInRound: null,
        eliminatedReason: null,
        wasDecider: false,
        stats: { savedCount: 0, betrayedCount: 0, shoutsCount: 0 }
      });
    }
    broadcastState();
  });

  socket.on("host:startGame", () => {
    if (state.players.length < 2) return;
    clearTimers();
    state.phase = "intro";
    state.introStep = 0;
    broadcastState();
  });

  socket.on("host:nextStep", () => {
    if (state.phase === "intro") {
      if (state.introStep < 2) {
        state.introStep += 1;
        broadcastState();
      } else {
        startMapTransition(1);
      }
    } else if (state.phase === "map" && state.currentRound) {
      startRound(state.currentRound);
    } else if (state.phase === "outcome") {
      advanceAfterOutcome();
    }
  });

  socket.on("host:togglePause", () => {
    if (state.phase !== "round") return;
    state.paused = !state.paused;
    broadcastState();
  });

  socket.on("host:forceResolve", (result: "success" | "fail" | "betrayal") => {
    if (state.phase !== "round") return;
    resolveRound(result);
  });

  socket.on("host:restart", (payload?: { keepPlayers?: boolean }) => {
    resetGame(payload?.keepPlayers ?? true);
  });

  socket.on("disconnect", () => {
    const pid = socketToPlayer.get(socket.id);
    if (pid) {
      const p = getPlayer(pid);
      if (p && !p.isBot) {
        p.connected = false;
        broadcastState();
      }
      socketToPlayer.delete(socket.id);
    }
  });
});

// SPA fallback for /host, /play, etc.
app.get("*", (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🎮 «Охота за актами ФГИС ТП» запущена!`);
  console.log(`📺 Главный экран (TV):  http://localhost:${PORT}/host`);
  console.log(`📱 Телефон игрока:      ${state.joinUrl}\n`);
});
