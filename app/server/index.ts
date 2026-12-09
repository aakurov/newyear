import express from "express";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import QRCode from "qrcode";
import { CHARACTERS, ROUNDS, accName, counted, did, isCaptchaValid } from "../shared/roster.js";
import { EMPTY_PROGRESS } from "../shared/types.js";
import type {
  AwardItem,
  CharacterId,
  FinaleInfo,
  GameState,
  LiveReaction,
  OutcomeInfo,
  PlayerState,
  RoundId,
  RoundLiveProgress,
  RoundResult
} from "../shared/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

const MAP_DURATION_MS = 5200;
const OUTCOME_DURATION_MS = 6800;
const MAX_PLAYERS = CHARACTERS.length;
const SHOUT_TTL_MS = 5000;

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

const envPublicUrl = process.env.PUBLIC_URL || "";
const deployedPublicUrl =
  process.env.RENDER_EXTERNAL_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "");
const lanJoinUrl = `http://${getLanIp()}:${PORT}/play`;
const PRIVATE_HOST =
  /^(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)$/i;

/**
 * Link behind the QR code: the host's tunnel if they typed one, else the public address this
 * very request came from (Render / Cloudflare tunnel), else the laptop's Wi-Fi IP.
 */
function resolveJoinUrl(req: express.Request): string {
  if (state.joinUrl) return state.joinUrl;
  if (envPublicUrl) return `${envPublicUrl.replace(/\/$/, "")}/play`;
  const host = (req.get("host") || "").trim();
  if (host && !PRIVATE_HOST.test(host.replace(/:\d+$/, ""))) {
    const proto = req.get("x-forwarded-proto") || req.protocol || "http";
    return `${proto}://${host}/play`;
  }
  return deployedPublicUrl ? `${deployedPublicUrl.replace(/\/$/, "")}/play` : lanJoinUrl;
}

const app = express();
app.use(express.json({ limit: "4kb" }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  // Short heartbeat: a locked iPhone is noticed (and recovered) within seconds, not 45.
  pingInterval: 10000,
  pingTimeout: 8000,
  maxHttpBufferSize: 16 * 1024
});

// Serve built client in production mode
const distDir = path.resolve(__dirname, "../dist");
app.use(express.static(distDir));
app.use("/assets", express.static(path.resolve(__dirname, "../public/assets")));

function freshPlayer(charId: CharacterId, playerId: string, isBot: boolean): PlayerState {
  const def = CHARACTERS.find((c) => c.id === charId)!;
  return {
    playerId,
    characterId: def.id,
    name: def.name,
    shortName: def.shortName,
    accName: def.accName,
    female: def.female,
    photoUrl: def.photoUrl,
    portraitUrl: def.portraitUrl,
    accent: def.accent,
    alive: true,
    connected: true,
    isBot,
    eliminatedInRound: null,
    eliminatedReason: null,
    wasDecider: false,
    stats: { savedCount: 0, betrayedCount: 0, shoutsCount: 0 }
  };
}

const state: GameState = {
  phase: "lobby",
  paused: false,
  currentRound: null,
  roundMeta: null,
  deciderId: null,
  activePlayerIds: [],
  playerStatuses: {},
  target1Id: null,
  target2Id: null,
  timerLeft: 0,
  timerTotal: 0,
  introStep: 0,
  players: [],
  reactions: [],
  liveProgress: { ...EMPTY_PROGRESS },
  lastOutcome: null,
  finale: null,
  joinUrl: envPublicUrl ? `${envPublicUrl.replace(/\/$/, "")}/play` : ""
};

const socketToPlayer = new Map<string, string>();
const lastShoutAt = new Map<string, number>();
const timesTargeted = new Map<string, number>();
const timers = new Map<string, NodeJS.Timeout>();

function schedule(name: string, fn: () => void, ms: number) {
  cancel(name);
  timers.set(name, setTimeout(fn, ms));
}

function cancel(name: string) {
  const t = timers.get(name);
  if (t) clearTimeout(t);
  timers.delete(name);
}

function clearRoundTimers() {
  for (const name of [...timers.keys()]) {
    if (name === "tick" || name === "auto" || name === "botProgress" || name === "botResolve" || name.startsWith("botDone:")) {
      cancel(name);
    }
  }
}

function broadcastState() {
  const now = Date.now();
  state.reactions = state.reactions.filter((r) => now - r.createdAt < SHOUT_TTL_MS);
  io.emit("state", state);
}

function getPlayer(playerId: string | null | undefined): PlayerState | undefined {
  if (!playerId) return undefined;
  return state.players.find((p) => p.playerId === playerId);
}

function getAlivePlayers(): PlayerState[] {
  return state.players.filter((p) => p.alive);
}

function pickRoundRoles() {
  const alive = getAlivePlayers();
  if (alive.length === 0) return;

  // Trap 2 colleagues when 4+ players are alive; trap only 1 when fewer than 4 are alive.
  const trapCount = alive.length >= 4 ? 2 : 1;

  // Pick trapped players from least-targeted so far. If there's only 1 human in the room (solo rehearsal),
  // keep that human out of the trap so they always get to play the mini-game.
  const humans = alive.filter((p) => !p.isBot);
  const trapCandidates = [...alive].sort((a, b) => {
    if (humans.length === 1) {
      if (!a.isBot && b.isBot) return 1;
      if (a.isBot && !b.isBot) return -1;
    }
    const ta = timesTargeted.get(a.playerId) ?? 0;
    const tb = timesTargeted.get(b.playerId) ?? 0;
    if (ta !== tb) return ta - tb;
    return Math.random() - 0.5;
  });

  const trapped = trapCandidates.slice(0, Math.min(trapCount, Math.max(1, alive.length - 1)));
  const trappedIds = new Set(trapped.map((p) => p.playerId));

  const p1 = trapped[0] ?? alive[0];
  const p2 = trapped[1] ?? p1;
  state.target1Id = p1.playerId;
  state.target2Id = p2.playerId;
  timesTargeted.set(p1.playerId, (timesTargeted.get(p1.playerId) ?? 0) + 1);
  if (p2.playerId !== p1.playerId) {
    timesTargeted.set(p2.playerId, (timesTargeted.get(p2.playerId) ?? 0) + 1);
  }

  // Everyone else alive plays the mini-game simultaneously!
  const active = alive.filter((p) => !trappedIds.has(p.playerId));
  state.activePlayerIds = active.map((p) => p.playerId);
  state.playerStatuses = {};
  for (const p of active) {
    p.wasDecider = true;
    state.playerStatuses[p.playerId] = "playing";
  }

  // Keep deciderId pointing to the first active human (or first active player) for backwards compatibility
  const lead = active.find((p) => !p.isBot) ?? active[0] ?? alive[0];
  state.deciderId = lead?.playerId ?? null;
}

function startMapTransition(nextRound: RoundId) {
  clearRoundTimers();
  state.phase = "map";
  state.currentRound = nextRound;
  state.roundMeta = null;
  state.lastOutcome = null;
  state.activePlayerIds = [];
  state.playerStatuses = {};
  state.paused = false;
  state.timerLeft = 0;
  state.timerTotal = 0;
  broadcastState();

  schedule("auto", () => {
    if (state.phase === "map" && state.currentRound === nextRound) startRound(nextRound);
  }, MAP_DURATION_MS);
}

function startRound(roundId: RoundId) {
  clearRoundTimers();
  const meta = ROUNDS[roundId];
  state.phase = "round";
  state.paused = false;
  state.currentRound = roundId;
  state.roundMeta = meta;
  state.timerTotal = meta.durationSec;
  state.timerLeft = meta.durationSec;
  state.liveProgress = { ...EMPTY_PROGRESS, r2Selected: [] };
  pickRoundRoles();
  broadcastState();

  const activePlayers = state.activePlayerIds.map((id) => getPlayer(id)).filter((p): p is PlayerState => Boolean(p));
  const activeHumans = activePlayers.filter((p) => !p.isBot);
  const activeBots = activePlayers.filter((p) => p.isBot);

  if (activeBots.length > 0) {
    if (activeHumans.length === 0) {
      schedule("botProgress", botTick, 900);
    }
    // Each bot finishes its own mini-game after a natural delay so the Host TV checkmarks light up live
    activeBots.forEach((bot, idx) => {
      const delayMs = 3500 + idx * 1400 + Math.floor(Math.random() * 1800);
      schedule(
        `botDone:${bot.playerId}`,
        () => {
          if (state.phase !== "round" || state.currentRound !== roundId) return;
          if (state.playerStatuses[bot.playerId] !== "playing") return;
          state.playerStatuses[bot.playerId] = "done";
          bot.stats.savedCount += 1;
          const allDone = state.activePlayerIds.every((id) => state.playerStatuses[id] === "done");
          if (allDone) {
            resolveRound("success", bot.playerId);
          } else {
            broadcastState();
          }
        },
        Math.min(delayMs, (meta.durationSec - 3) * 1000)
      );
    });
  }

  schedule("tick", tickSecond, 1000);
}

/** Plausible live telemetry for a bot decider. */
function botTick() {
  if (state.phase !== "round" || state.paused) {
    schedule("botProgress", botTick, 700);
    return;
  }
  const lp = state.liveProgress;
  const r = state.currentRound;
  if (r === 1 && lp.r1Clicks < 3 && Math.random() < 0.5) lp.r1Clicks += 1;
  if (r === 1 && Math.random() < 0.12) lp.r1Fakes += 1;
  if (r === 2 && lp.r2Selected.length < 2 && Math.random() < 0.45) {
    const nextId = ["crutch", "plantain", "pelmeni", "cup", "cat"][Math.floor(Math.random() * 5)];
    if (!lp.r2Selected.includes(nextId)) lp.r2Selected = [...lp.r2Selected, nextId];
  }
  if (r === 3 && Math.random() < 0.55) {
    const path = [5, 10, 15, 13];
    const v = lp.r3Value;
    lp.r3Taps += 1;
    if (lp.r3Resets === 0 && Math.random() < 0.12) {
      lp.r3Value = 0;
      lp.r3Resets += 1;
    } else {
      lp.r3Value = path.includes(v) ? path[Math.min(path.indexOf(v) + 1, path.length - 1)] : 5;
    }
  }
  if (r === 4) {
    if (lp.r4Traps < 1 && lp.r4ScrollPct > 30 && Math.random() < 0.1) {
      lp.r4ScrollPct = Math.max(0, lp.r4ScrollPct - 28);
      lp.r4Traps += 1;
    } else {
      lp.r4ScrollPct = Math.min(97, lp.r4ScrollPct + 6 + Math.floor(Math.random() * 9));
    }
  }
  broadcastState();
  schedule("botProgress", botTick, 650 + Math.random() * 500);
}

function tickSecond() {
  if (state.phase !== "round") return;
  if (!state.paused) {
    state.timerLeft -= 1;
    if (state.timerLeft <= 0) {
      state.timerLeft = 0;
      broadcastState();
      resolveRound("fail");
      return;
    }
    broadcastState();
  }
  schedule("tick", tickSecond, 1000);
}

function eliminate(player: PlayerState | undefined, roundId: RoundId, reason: string) {
  if (!player || !player.alive) return;
  player.alive = false;
  player.eliminatedInRound = roundId;
  player.eliminatedReason = reason;
}

function resolveRound(result: RoundResult, actorId?: string) {
  if (state.phase !== "round" || !state.currentRound) return;
  clearRoundTimers();

  const roundId = state.currentRound;
  const decider = getPlayer(actorId ?? state.deciderId);
  const p1 = getPlayer(state.target1Id);
  const p2 = getPlayer(state.target2Id);

  let eliminated: PlayerState | undefined;
  let headline = "";
  let description = "";

  const d = decider?.shortName ?? "Команда";
  const n1 = p1?.shortName ?? "Коллега";
  const n2 = p2?.shortName ?? n1;
  const savedNames = p2 && p2.playerId !== p1?.playerId ? `${n1} и ${n2}` : n1;
  const multi = state.activePlayerIds.length > 1;

  if (result === "success") {
    if (!actorId && decider) decider.stats.savedCount += 1;
    if (roundId === 1) {
      headline = "ВСЕ СОЗВОНЫ ОТКЛОНЕНЫ!";
      description = multi
        ? `Вся команда справилась и поймала убегающий крестик! ${savedNames} вырвались из календаря!`
        : `${d} ${did(decider, "поймал", "поймала")} убегающий синий крестик! ${savedNames} на свободе!`;
    } else if (roundId === 2) {
      headline = "ВЫ ТОЧНО НЕ НЕЙРОСЕТЬ!";
      description = multi
        ? `Вся команда прошла капчу ФГИС ТП — прод держится на костылях, ${savedNames} спасены!`
        : `${d} ${did(decider, "прошёл", "прошла")} капчу ФГИС ТП — команда идёт дальше!`;
    } else if (roundId === 3) {
      headline = "СТАБИЛЬНОСТЬ 13 — БАЗА СПАСЕНА!";
      description = multi
        ? `Все игроки выставили ровно 13 и остановили DROP DATABASE! Вперёд, к логову Муляжа!`
        : `${d} ${did(decider, "остановил", "остановила")} DROP DATABASE в последнюю секунду!`;
    } else {
      headline = "АКТЫ ФГИС ТП СПАСЕНЫ!";
      description = multi
        ? `Вся команда доскроллила 47-й том ИБ и выхватила акты прямо из рук Мистера Муляжа!`
        : `${d} ${did(decider, "долетел", "долетела")} до конца 47-го тома и ${did(decider, "выхватил", "выхватила")} акты!`;
    }
  } else if (result === "betrayal") {
    if (decider) decider.stats.betrayedCount += 1;
    eliminated = p1 && p1.alive ? p1 : p2;
    if (eliminated) {
      if (roundId === 1) {
        eliminate(eliminated, roundId, did(eliminated, "Улетел в срочный созвон до полуночи", "Улетела в срочный созвон до полуночи"));
        headline = `${eliminated.shortName.toUpperCase()} ${did(eliminated, "ДОБАВЛЕН", "ДОБАВЛЕНА")} В КОПИЮ!`;
        description = `${d} ${did(decider, "принял", "приняла")} приглашение ради команды — ${eliminated.shortName} теперь на бесконечном дейлике!`;
      } else if (roundId === 2) {
        eliminate(eliminated, roundId, did(eliminated, "Забанен как нейросеть (код 418)", "Забанена как нейросеть (код 418)"));
        headline = `${eliminated.shortName.toUpperCase()} — ОФИЦИАЛЬНО РОБОТ!`;
        description = `${d} ${did(decider, "подставил", "подставила")} коллегу вместо капчи. ${eliminated.shortName} уходит в карантин ботов!`;
      } else if (roundId === 3) {
        eliminate(eliminated, roundId, did(eliminated, "Попал под пятничный деплой", "Попала под пятничный деплой"));
        headline = "ДЕПЛОЙ В ПЯТНИЦУ!";
        description = `${d} ${did(decider, "нажал", "нажала")} красную кнопку — прод рухнул прямо на ${accName(eliminated)}, зато дверь открыта!`;
      } else {
        eliminate(eliminated, roundId, did(eliminated, "Уведён отделом ИБ на повторный инструктаж", "Уведена отделом ИБ на повторный инструктаж"));
        headline = `ПОДПИСАНО ЗА ${accName(eliminated).toUpperCase()}!`;
        description = `${d} ${did(decider, "схитрил", "схитрила")} в самом финале — отдел ИБ уводит ${accName(eliminated)}, а акты наши!`;
      }
    } else {
      headline = "ОШИБКА 404: КОЛЛЕГА НЕ НАЙДЕН!";
      description = `${d} нажал красную кнопку, но сливать уже некого — команда и так поредела.`;
    }
  } else {
    eliminated = roundId === 4 ? decider : p2 && p2.alive ? p2 : p1;
    if (eliminated) {
      if (roundId === 1) {
        eliminate(eliminated, roundId, "Засосало в синк без повестки");
        headline = "ВРЕМЯ ВЫШЛО — СОЗВОН НАЧАЛСЯ!";
        description = `Окна календаря победили! ${eliminated.shortName} проваливается в вечный созвон на удалёнке!`;
      } else if (roundId === 2) {
        eliminate(eliminated, roundId, "Ошибка 418: Я чайник");
        headline = "КАПЧА ПРОВАЛЕНА (КОД 418)!";
        description = `Система посчитала команду ботами — ${eliminated.shortName} ${did(eliminated, "отправлен", "отправлена")} в бан на удалёнку!`;
      } else if (roundId === 3) {
        eliminate(eliminated, roundId, "Улетел в бэкап (DROP DATABASE)");
        headline = "DROP DATABASE СРАБОТАЛ!";
        description = `Люк открылся! ${eliminated.shortName} улетает в ночной бэкап, остальные бегут дальше!`;
      } else {
        eliminate(eliminated, roundId, did(eliminated, "Завис на 47-м томе ИБ", "Зависла на 47-м томе ИБ"));
        headline = "РЕГЛАМЕНТ ИБ СЛИШКОМ ДЛИННЫЙ!";
        description = `Отдел ИБ забирает ${accName(eliminated)} на повторный инструктаж, но остальные успевают выхватить акты!`;
      }
    } else {
      headline = "ОШИБКА 418: Я ЧАЙНИК!";
      description = "Таймер сгорел, но падать уже некому — команда держится из последних сил.";
    }
  }

  const outcome: OutcomeInfo = {
    roundId,
    type: result,
    headline,
    description,
    eliminatedPlayerId: eliminated && !eliminated.alive ? eliminated.playerId : null,
    eliminatedPlayerName: eliminated && !eliminated.alive ? eliminated.shortName : null,
    deciderName: d
  };

  state.lastOutcome = outcome;
  state.phase = "outcome";
  state.paused = false;
  broadcastState();

  schedule("auto", () => {
    if (state.phase === "outcome") advanceAfterOutcome();
  }, OUTCOME_DURATION_MS);
}

function advanceAfterOutcome() {
  clearRoundTimers();
  const current = state.currentRound ?? 1;
  if (current >= 4 || getAlivePlayers().length <= 1) {
    finishGame();
  } else {
    startMapTransition((current + 1) as RoundId);
  }
}

function finishGame() {
  clearRoundTimers();
  const survivors = getAlivePlayers();
  const last = state.lastOutcome;
  const endedEarly = (state.currentRound ?? 1) < 4;

  let ending: FinaleInfo["ending"] = "perfect";
  let headline = "ГОСТ И ИБ ТОРЖЕСТВУЮТ!";
  let description =
    "Мистер Муляж повержен и отправлен читать ГОСТы. Подписанные акты ФГИС ТП вернулись команде!";

  if (last?.type === "betrayal") {
    ending = "betrayal";
    headline = "ПОБЕДА ЛЮБОЙ ЦЕНОЙ!";
    description =
      "Акты ФГИС ТП вырваны у Мистера Муляжа… пусть и ценой коллег, сосланных в отдел ИБ. Муляж повержен!";
  } else if (last?.type === "fail" || survivors.length === 0) {
    ending = "chaotic";
    headline = "АКТЫ — ПО КОПИИ!";
    description = endedEarly
      ? "Команда поредела раньше времени, но выжившие выхватили акты из лап Муляжа. Приз делится на всех!"
      : "Регламент ИБ так и не дочитан, но выжившие выхватили акты и делят приз. Муляж рвёт том 47 на куски!";
  }

  const awards: AwardItem[] = [];
  const taken = new Set<string>();
  const award = (title: string, emoji: string, pick: PlayerState[] | undefined, reason: (p: PlayerState) => string) => {
    const winner = pick?.find((p) => !taken.has(p.playerId));
    if (!winner) return;
    taken.add(winner.playerId);
    awards.push({
      title,
      emoji,
      winnerName: winner.name,
      winnerCharacterId: winner.characterId,
      reason: reason(winner)
    });
  };
  const byStat = (key: "savedCount" | "betrayedCount" | "shoutsCount") =>
    [...state.players].filter((p) => p.stats[key] > 0).sort((a, b) => b.stats[key] - a.stats[key]);

  if (state.players.length > 0) {
    award(
      "Повелитель костылей",
      "🏆",
      byStat("savedCount"),
      (p) => `Честно ${did(p, "прошёл", "прошла")} бесячий UX (${counted(p.stats.savedCount, "раз", "раза", "раз")})`
    );
    award(
      "Деплой в пятницу",
      "😈",
      byStat("betrayedCount"),
      (p) => `Не ${did(p, "дрогнул", "дрогнула")} и ${did(p, "слил", "слила")} коллегу (${counted(p.stats.betrayedCount, "раз", "раза", "раз")})`
    );
    const firstOut = [...state.players]
      .filter((p) => !p.alive && p.eliminatedInRound !== null)
      .sort((a, b) => (a.eliminatedInRound ?? 99) - (b.eliminatedInRound ?? 99));
    award("Официально робот", "🤖", firstOut, (p) => p.eliminatedReason || did(p, "Ушёл на удалёнку первым", "Ушла на удалёнку первой"));
    award(
      "Диванный тимлид",
      "📢",
      byStat("shoutsCount"),
      (p) => `Накидал${p.female ? "а" : ""} ${counted(p.stats.shoutsCount, "ценный совет", "ценных совета", "ценных советов")} с телефона`
    );
  }

  state.finale = { ending, headline, description, survivors, awards };
  state.phase = "finale";
  broadcastState();
}

function resetGame(keepPlayers = true) {
  clearRoundTimers();
  state.phase = "lobby";
  state.paused = false;
  state.currentRound = null;
  state.roundMeta = null;
  state.deciderId = null;
  state.activePlayerIds = [];
  state.playerStatuses = {};
  state.target1Id = null;
  state.target2Id = null;
  state.timerLeft = 0;
  state.timerTotal = 0;
  state.introStep = 0;
  state.reactions = [];
  state.liveProgress = { ...EMPTY_PROGRESS, r2Selected: [] };
  state.lastOutcome = null;
  state.finale = null;
  timesTargeted.clear();

  if (keepPlayers) {
    state.players = state.players
      .filter((p) => !p.isBot)
      .map((p) => ({ ...p, ...freshPlayer(p.characterId, p.playerId, false), connected: p.connected }));
  } else {
    state.players = [];
    socketToPlayer.clear();
  }
  broadcastState();
}

/** Clamp whatever the decider's phone sends so a glitchy client cannot corrupt the show. */
function sanitizeProgress(patch: Record<string, unknown>, current: RoundLiveProgress, round: RoundId): RoundLiveProgress {
  const num = (v: unknown, lo: number, hi: number, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fallback;
  const next = { ...current, r2Selected: [...current.r2Selected] };
  if (round === 1) {
    if ("r1Clicks" in patch) next.r1Clicks = num(patch.r1Clicks, 0, 3, current.r1Clicks);
    if ("r1Fakes" in patch) next.r1Fakes = num(patch.r1Fakes, 0, 99, current.r1Fakes);
  } else if (round === 2) {
    if (Array.isArray(patch.r2Selected)) {
      next.r2Selected = [...new Set(patch.r2Selected.filter((x): x is string => typeof x === "string"))].slice(0, 2);
    }
    if ("r2Tries" in patch) next.r2Tries = num(patch.r2Tries, 0, 99, current.r2Tries);
  } else if (round === 3) {
    if ("r3Value" in patch) next.r3Value = num(patch.r3Value, 0, 20, current.r3Value);
    if ("r3Taps" in patch) next.r3Taps = num(patch.r3Taps, 0, 99, current.r3Taps);
    if ("r3Resets" in patch) next.r3Resets = num(patch.r3Resets, 0, 99, current.r3Resets);
  } else if (round === 4) {
    if ("r4ScrollPct" in patch) next.r4ScrollPct = num(patch.r4ScrollPct, 0, 100, current.r4ScrollPct);
    if ("r4Traps" in patch) next.r4Traps = num(patch.r4Traps, 0, 99, current.r4Traps);
  }
  return next;
}

// API: QR code generator (auto-uses the public address of this request unless the host set a tunnel link)
app.get("/api/qr", async (req, res) => {
  const url = resolveJoinUrl(req);
  try {
    const dataUrl = await QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#1E2430", light: "#FFFFFF" }
    });
    res.setHeader("Cache-Control", "no-store");
    res.json({ url, dataUrl });
  } catch {
    res.status(500).json({ error: "QR generation failed" });
  }
});

// Socket.IO handlers
io.on("connection", (socket) => {
  socket.emit("state", state);

  const bindPlayer = (player: PlayerState) => {
    // One socket = one player: drop the previous binding of this socket (e.g. after a full reset).
    socketToPlayer.set(socket.id, player.playerId);
    player.connected = true;
  };

  // App-level round trip so a resumed phone can tell a zombie transport from a live one.
  socket.on("ping:app", (ack?: (reply: string) => void) => ack?.("pong"));

  // Player joins (lobby only) or re-joins by their stored playerId
  socket.on(
    "player:join",
    (
      payload: { playerId: string; characterId: CharacterId },
      ack?: (resp: { ok: boolean; error?: string; player?: PlayerState }) => void
    ) => {
      const playerId = typeof payload?.playerId === "string" ? payload.playerId.slice(0, 64) : "";
      const charDef = CHARACTERS.find((c) => c.id === payload?.characterId);
      if (!playerId || !charDef) {
        ack?.({ ok: false, error: "Персонаж не найден" });
        return;
      }

      // Reconnect of a known player works at any phase.
      const existingById = state.players.find((p) => p.playerId === playerId);
      if (existingById) {
        bindPlayer(existingById);
        broadcastState();
        ack?.({ ok: true, player: existingById });
        return;
      }

      if (state.phase !== "lobby") {
        ack?.({ ok: false, error: "Игра уже идёт — болей за команду!", spectator: true } as never);
        return;
      }

      const taken = state.players.find((p) => p.characterId === payload.characterId);
      if (taken) {
        if (taken.isBot || !taken.connected) {
          // Take over a bot or a disconnected slot.
          const fresh = { ...freshPlayer(payload.characterId, playerId, false), alive: taken.alive };
          if (!taken.alive) {
            fresh.eliminatedInRound = taken.eliminatedInRound;
            fresh.eliminatedReason = taken.eliminatedReason;
          }
          state.players = state.players.map((p) => (p === taken ? fresh : p));
          if (state.deciderId === taken.playerId) state.deciderId = fresh.playerId;
          if (state.target1Id === taken.playerId) state.target1Id = fresh.playerId;
          if (state.target2Id === taken.playerId) state.target2Id = fresh.playerId;
          if (state.activePlayerIds.includes(taken.playerId)) {
            state.activePlayerIds = state.activePlayerIds.map((id) => (id === taken.playerId ? fresh.playerId : id));
            const st = state.playerStatuses[taken.playerId];
            delete state.playerStatuses[taken.playerId];
            state.playerStatuses[fresh.playerId] = st ?? "playing";
          }
          bindPlayer(fresh);
          broadcastState();
          ack?.({ ok: true, player: fresh });
          return;
        }
        ack?.({ ok: false, error: `${charDef.shortName} уже ${did(charDef, "занят", "занята")}!` });
        return;
      }

      if (state.players.length >= MAX_PLAYERS) {
        ack?.({ ok: false, error: "Команда уже укомплектована — болей за своих!", spectator: true } as never);
        return;
      }

      const newPlayer = freshPlayer(payload.characterId, playerId, false);
      state.players.push(newPlayer);
      bindPlayer(newPlayer);
      broadcastState();
      ack?.({ ok: true, player: newPlayer });
    }
  );

  // Auto-reconnect by saved playerId (screen unlock, network drop, page reload)
  socket.on("player:reconnect", (payload: { playerId: string }, ack?: (resp: { ok: boolean; player?: PlayerState }) => void) => {
    const existing = getPlayer(payload?.playerId);
    if (existing) {
      bindPlayer(existing);
      broadcastState();
      ack?.({ ok: true, player: existing });
    } else {
      ack?.({ ok: false });
    }
  });

  // Live progress updates from any active player so the Host TV mirrors activity in real time
  socket.on("round:progress", (patch: Record<string, unknown>) => {
    const pid = socketToPlayer.get(socket.id);
    if (state.phase !== "round" || state.paused || !pid || !state.activePlayerIds.includes(pid) || !state.currentRound) return;
    if (state.playerStatuses[pid] !== "playing") return;
    if (!patch || typeof patch !== "object") return;
    state.liveProgress = sanitizeProgress(patch, state.liveProgress, state.currentRound);
    broadcastState();
  });

  // Any active player submits their mini-game result; team wins only when EVERYONE finishes!
  socket.on("round:resolve", (payload: { result: RoundResult }) => {
    const pid = socketToPlayer.get(socket.id);
    if (state.phase !== "round" || !pid || !state.activePlayerIds.includes(pid)) return;
    if (state.playerStatuses[pid] !== "playing") return;
    const result = payload?.result;
    if (result !== "success" && result !== "fail" && result !== "betrayal") return;

    if (result === "betrayal") {
      resolveRound("betrayal", pid);
      return;
    }

    if (result === "fail") {
      state.playerStatuses[pid] = "failed";
      resolveRound("fail", pid);
      return;
    }

    // Co-op success: mark this player done; win only when ALL active players succeed!
    state.playerStatuses[pid] = "done";
    const actor = getPlayer(pid);
    if (actor) actor.stats.savedCount += 1;
    const allDone = state.activePlayerIds.every((id) => state.playerStatuses[id] === "done");
    if (allDone) {
      resolveRound("success", pid);
    } else {
      broadcastState();
    }
  });

  // Eliminated players and the audience shout onto the big screen
  socket.on("player:shout", (payload: { text: string }) => {
    const now = Date.now();
    const last = lastShoutAt.get(socket.id) ?? 0;
    if (now - last < 1100) return;
    const cleanText = String(payload?.text || "")
      .replace(/[\u0000-\u001f<>]/g, "")
      .slice(0, 40)
      .trim();
    if (!cleanText) return;
    lastShoutAt.set(socket.id, now);

    // Players and the audience share the rate limit; only players score the "тимлид" award.
    const player = getPlayer(socketToPlayer.get(socket.id));
    if (player) player.stats.shoutsCount += 1;

    const reaction: LiveReaction = {
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      senderName: player ? player.shortName : "ЗАЛ",
      senderCharacterId: player?.characterId ?? null,
      text: cleanText,
      xPercent: 10 + Math.floor(Math.random() * 70),
      createdAt: now
    };
    state.reactions.push(reaction);
    if (state.reactions.length > 8) state.reactions.shift();
    broadcastState();
  });

  // ---------------- HOST CONTROLS (restaurant safety net) ----------------
  // An empty string drops the custom link and returns to the automatic address.
  socket.on("host:setJoinUrl", (url: string) => {
    if (typeof url !== "string") return;
    const clean = url.trim();
    if (clean !== "" && !/^https?:\/\/\S+$/i.test(clean)) return;
    state.joinUrl = clean;
    broadcastState();
  });

  socket.on("host:addBots", (payload?: { fill?: boolean }) => {
    if (state.phase !== "lobby") return;
    const takenIds = new Set(state.players.map((p) => p.characterId));
    const target = payload?.fill === false ? Math.min(3, MAX_PLAYERS) : MAX_PLAYERS;
    for (const charDef of CHARACTERS) {
      if (state.players.length >= target) break;
      if (takenIds.has(charDef.id)) continue;
      const bot = freshPlayer(charDef.id, `bot-${charDef.id}`, true);
      state.players.push(bot);
      takenIds.add(charDef.id);
    }
    broadcastState();
  });

  socket.on("host:removeBots", () => {
    if (state.phase !== "lobby") return;
    state.players = state.players.filter((p) => !p.isBot);
    broadcastState();
  });

  socket.on("host:startGame", () => {
    if (state.players.length < 2) return;
    clearRoundTimers();
    state.players = state.players.map((p) => ({ ...p, wasDecider: false }));
    timesTargeted.clear();
    state.phase = "intro";
    state.introStep = 0;
    state.currentRound = null;
    state.roundMeta = null;
    state.lastOutcome = null;
    state.finale = null;
    state.reactions = [];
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

  // Skip the countdown for a frozen phone: jump to the last second.
  socket.on("host:skipTimer", () => {
    if (state.phase !== "round") return;
    state.timerLeft = 1;
    broadcastState();
  });

  // Auto-decide on behalf of a stuck decider.
  socket.on("host:forceResolve", (result: RoundResult) => {
    if (state.phase !== "round") return;
    if (result !== "success" && result !== "fail" && result !== "betrayal") return;
    resolveRound(result);
  });

  socket.on("host:restart", (payload?: { keepPlayers?: boolean }) => {
    resetGame(payload?.keepPlayers ?? true);
  });

  socket.on("disconnect", () => {
    const pid = socketToPlayer.get(socket.id);
    lastShoutAt.delete(socket.id);
    socketToPlayer.delete(socket.id);
    // Another tab of the same player may still be connected.
    const stillConnected = [...socketToPlayer.values()].includes(pid ?? "");
    const p = getPlayer(pid ?? null);
    if (p && !p.isBot && !stillConnected) {
      p.connected = false;
      broadcastState();
    }
  });
});

// SPA fallback for /host, /play, etc.
app.get("*", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(distDir, "index.html"));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🎮 «Охота за актами ФГИС ТП» запущена!`);
  console.log(`📺 Главный экран (TV):  http://localhost:${PORT}/host`);
  console.log(`📱 Телефон игрока:      ${state.joinUrl || lanJoinUrl}\n`);
});
