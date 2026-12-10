import express from "express";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import QRCode from "qrcode";
import { CHARACTERS, ROUNDS, did, formatSec, joinNames, pointsFor } from "../shared/roster.js";
import type {
  AwardItem,
  CharacterId,
  FinaleInfo,
  GameState,
  LiveReaction,
  OutcomeInfo,
  PlayerState,
  RoundId,
  RoundOutcomeType,
  RoundRow
} from "../shared/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

/** How long every beat of the theft scene stays on screen (the host's «Дальше» skips ahead). */
const INTRO_STEP_MS = [3600, 3400, 3600, 3200, 3400, 3400, 6000];
/** Everything below auto-advances, so the show never stalls if the host steps away. */
const ROUTE_MS = 8000;
/** «Что сделал Муляж» on the phones (the mockup switches it to the rules after 5.5 seconds). */
const BRIEF_SEC = 5.5;
const RULES_SEC = 10;
const OUTCOME_MS = 16000;
const RESULTS_MS = 30000;
const FINALE_MS = 14000;
const MAX_PLAYERS = CHARACTERS.length;
const SHOUT_TTL_MS = 5000;
const TICK_MS = 200;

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

// Render probes this directly, without reading from the static filesystem.
app.get("/api/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json({
    ok: true,
    commit: process.env.RENDER_GIT_COMMIT ?? null,
    phase: state.phase,
    round: state.currentRound,
    players: state.players.length
  });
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
    portraitUrl: def.portraitUrl,
    alive: true,
    connected: true,
    isBot,
    eliminatedInRound: null,
    eliminatedReason: null,
    score: 0,
    stats: { finishes: 0, lastFinishes: 0, shoutsCount: 0, trapped: 0, totalSec: 0 }
  };
}

const state: GameState = {
  phase: "lobby",
  paused: false,
  currentRound: null,
  roundMeta: null,
  trappedIds: [],
  playerStatuses: {},
  roundTimes: {},
  timerLeft: 0,
  timerTotal: 0,
  puzzleSeed: 0,
  introStep: 0,
  players: [],
  reactions: [],
  lastOutcome: null,
  finale: null,
  joinUrl: envPublicUrl ? `${envPublicUrl.replace(/\/$/, "")}/play` : "",
  hostMuted: false
};

// Rules and gameplay use the same clock, with a fresh start for each phase.
let clockStartedAt = 0;
let pausedAt = 0;
let pausedMs = 0;
let firstDone: { playerId: string; sec: number } | null = null;

const socketToPlayer = new Map<string, string>();
const lastShoutAt = new Map<string, number>();
const timesTargeted = new Map<string, number>();
const timers = new Map<string, NodeJS.Timeout>();

function schedule(name: string, fn: () => void, ms: number) {
  cancel(name);
  timers.set(name, setTimeout(fn, ms));
}

/** Cancel one timer, every timer whose name starts with the prefix, or all of them. */
function cancel(prefix = "") {
  for (const name of [...timers.keys()]) {
    if (name.startsWith(prefix)) {
      clearTimeout(timers.get(name));
      timers.delete(name);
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

function playersOf(ids: (string | null | undefined)[]): PlayerState[] {
  return ids.map((id) => getPlayer(id)).filter((p): p is PlayerState => Boolean(p));
}

function elapsedSec(): number {
  const pausedNow = state.paused ? Date.now() - pausedAt : 0;
  return Math.max(0, (Date.now() - clockStartedAt - pausedMs - pausedNow) / 1000);
}

function startClock(seconds: number) {
  state.timerTotal = seconds;
  state.timerLeft = seconds;
  state.paused = false;
  clockStartedAt = Date.now();
  pausedAt = 0;
  pausedMs = 0;
  schedule("tick", tick, TICK_MS);
}

// ---- Show flow ------------------------------------------------------------------------------------

/** «Украли акты» — seven beats that play by themselves. */
function startIntro() {
  cancel();
  Object.assign(state, {
    phase: "intro",
    paused: false,
    currentRound: null,
    roundMeta: null,
    trappedIds: [],
    playerStatuses: {},
    roundTimes: {},
    timerLeft: 0,
    timerTotal: 0,
    introStep: 0,
    lastOutcome: null,
    finale: null,
    reactions: []
  } as Partial<GameState>);
  timesTargeted.clear();
  broadcastState();
  schedule("intro", () => nextIntroStep(), INTRO_STEP_MS[0]);
}

function nextIntroStep() {
  if (state.phase !== "intro") return;
  if (state.introStep >= INTRO_STEP_MS.length - 1) {
    startRoute(1);
    return;
  }
  state.introStep += 1;
  broadcastState();
  schedule("intro", () => nextIntroStep(), INTRO_STEP_MS[state.introStep]);
}

/**
 * «Четыре ловушки до актов» — the route board before a round. The trap is set here already, so the TV
 * names its participants while the phones get the briefing and the rules.
 */
function startRoute(roundId: RoundId) {
  cancel();
  const trapped = pickTrapped(getAlivePlayers());
  for (const p of trapped) p.stats.trapped += 1;
  Object.assign(state, {
    phase: "route",
    paused: false,
    currentRound: roundId,
    roundMeta: null,
    trappedIds: trapped.map((p) => p.playerId),
    playerStatuses: {},
    roundTimes: {},
    timerLeft: 0,
    timerTotal: 0,
    lastOutcome: null
  } as Partial<GameState>);
  broadcastState();
  schedule("route", () => {
    if (state.phase === "route" && state.currentRound === roundId) startBrief(roundId);
  }, ROUTE_MS);
}

/** «Что сделал Муляж»: the server holds the moment the rules (and with them the countdown) begin, whoever joined late. */
function startBrief(roundId: RoundId) {
  cancel();
  state.phase = "brief";
  state.roundMeta = ROUNDS[roundId];
  startClock(BRIEF_SEC);
  broadcastState();
}

/** «Ожидание старта»: the rules and the common ten-second countdown; neither counts as playing time. */
function startRules(roundId: RoundId) {
  cancel();
  state.phase = "rules";
  state.roundMeta = ROUNDS[roundId];
  startClock(RULES_SEC);
  broadcastState();
}

function pickTrapped(alive: PlayerState[]): PlayerState[] {
  // Two colleagues are trapped when four or more are alive, otherwise one.
  const trapCount = alive.length >= 4 ? 2 : 1;
  // Least-targeted first, so the trap moves around the team from round to round.
  const sorted = [...alive].sort((a, b) => {
    const ta = timesTargeted.get(a.playerId) ?? 0;
    const tb = timesTargeted.get(b.playerId) ?? 0;
    if (ta !== tb) return ta - tb;
    return Math.random() - 0.5;
  });
  const trapped = sorted.slice(0, Math.min(trapCount, alive.length));
  for (const p of trapped) timesTargeted.set(p.playerId, (timesTargeted.get(p.playerId) ?? 0) + 1);
  return trapped;
}

function startRound(roundId: RoundId) {
  cancel();
  const meta = ROUNDS[roundId];
  const alive = getAlivePlayers();
  // The trap was set when the route board opened; a round started without it gets one here.
  const trapped = state.trappedIds.length > 0 ? playersOf(state.trappedIds) : pickTrapped(alive);
  state.phase = "round";
  state.currentRound = roundId;
  state.roundMeta = meta;
  state.trappedIds = trapped.map((p) => p.playerId);
  state.playerStatuses = {};
  state.roundTimes = {};
  for (const p of alive) state.playerStatuses[p.playerId] = "playing";
  state.puzzleSeed = Math.floor(Math.random() * 1_000_000);
  state.lastOutcome = null;
  startClock(meta.durationSec);
  firstDone = null;
  broadcastState();

  // Bots play along: rescuers always make it, a trapped bot now and then misses the timer.
  for (const bot of alive.filter((p) => p.isBot)) {
    const stuck = state.trappedIds.includes(bot.playerId) && Math.random() < 0.35;
    if (stuck) continue;
    const delayMs = 4500 + Math.random() * 8500;
    schedule(`bot:${bot.playerId}`, () => {
      if (state.phase !== "round" || state.currentRound !== roundId) return;
      if (state.playerStatuses[bot.playerId] === "playing") finishPlayer(bot);
    }, Math.min(delayMs, (meta.durationSec - 2.5) * 1000));
  }
}

function tick() {
  if (state.phase !== "round" && state.phase !== "rules" && state.phase !== "brief") return;
  const elapsed = elapsedSec();
  if (elapsed >= state.timerTotal) {
    if (state.phase === "brief" && state.currentRound) {
      startRules(state.currentRound);
      return;
    }
    if (state.phase === "rules" && state.currentRound) {
      startRound(state.currentRound);
      return;
    }
    state.timerLeft = 0;
    resolveRound("fail");
    return;
  }
  const left = Math.ceil(state.timerTotal - elapsed);
  if (left !== state.timerLeft) {
    state.timerLeft = left;
    broadcastState();
  }
  schedule("tick", tick, TICK_MS);
}

/** A player closed the task on their phone. The team wins once everyone has. */
function finishPlayer(player: PlayerState) {
  if (state.playerStatuses[player.playerId] !== "playing") return;
  const sec = Math.round(elapsedSec() * 10) / 10;
  state.playerStatuses[player.playerId] = "done";
  state.roundTimes[player.playerId] = sec;
  player.stats.finishes += 1;
  player.stats.totalSec = Math.round((player.stats.totalSec + sec) * 10) / 10;
  if (!firstDone) firstDone = { playerId: player.playerId, sec };
  settlePlayers();
}

function settlePlayers() {
  const statuses = Object.values(state.playerStatuses);
  if (statuses.includes("playing")) broadcastState();
  else resolveRound(statuses.includes("failed") ? "fail" : "success");
}

function eliminate(player: PlayerState, roundId: RoundId, reason: string) {
  player.alive = false;
  player.eliminatedInRound = roundId;
  player.eliminatedReason = reason;
}

const ELIMINATION_REASON: Record<RoundId, (p: PlayerState) => string> = {
  1: (p) => did(p, "Завис в вечном созвоне", "Зависла в вечном созвоне"),
  2: (p) => did(p, "Забанен как нейросеть (код 418)", "Забанена как нейросеть (код 418)"),
  3: (p) => did(p, "Улетел в бэкап (DROP DATABASE)", "Улетела в бэкап (DROP DATABASE)"),
  4: (p) => did(p, "Уведен на повторный инструктаж ИБ", "Уведена на повторный инструктаж ИБ")
};

function resolveRound(type: RoundOutcomeType) {
  if (state.phase !== "round" || !state.currentRound) return;
  cancel();
  const roundId = state.currentRound;
  const duration = state.timerTotal;
  const now = elapsedSec();
  state.paused = false;

  // Whoever is still playing when the round ends has missed the timer.
  for (const [pid, status] of Object.entries(state.playerStatuses)) {
    if (status === "playing") state.playerStatuses[pid] = "failed";
  }
  const played = playersOf(Object.keys(state.playerStatuses));
  const finished = played.filter((p) => state.playerStatuses[p.playerId] === "done");
  const missed = played.filter((p) => state.playerStatuses[p.playerId] === "failed");
  const trapped = playersOf(state.trappedIds);
  const fallen = trapped.filter((p) => !p.alive || state.playerStatuses[p.playerId] === "failed");

  const times = [...finished].sort((a, b) => state.roundTimes[a.playerId] - state.roundTimes[b.playerId]);
  const rows: RoundRow[] = [...times, ...missed].map((p) => {
    const done = state.playerStatuses[p.playerId] === "done";
    const place = done ? times.indexOf(p) + 1 : null;
    const points = done ? pointsFor(state.roundTimes[p.playerId], duration) : 0;
    p.score += points;
    if (done && place === times.length && times.length > 1) p.stats.lastFinishes += 1;
    return { playerId: p.playerId, timeSec: done ? state.roundTimes[p.playerId] : null, points, place, eliminated: false };
  });
  for (const p of fallen) {
    if (p.alive) eliminate(p, roundId, ELIMINATION_REASON[roundId](p));
    const row = rows.find((r) => r.playerId === p.playerId);
    if (row) row.eliminated = true;
  }

  const lead = firstDone ? getPlayer(firstDone.playerId) : undefined;
  const outcome = buildOutcome(type, roundId, trapped, fallen, lead, firstDone?.sec ?? null, rows);
  state.lastOutcome = outcome;
  state.phase = "outcome";
  broadcastState();
  schedule("outcome", () => {
    if (state.phase === "outcome") showResults();
  }, OUTCOME_MS);
}

/**
 * Words of the outcome card. `\n` is the line break the TV card is designed around:
 * two lines in the scene plate of rounds 2–4, one line under the headline in round 1.
 */
function buildOutcome(
  type: RoundOutcomeType,
  roundId: RoundId,
  trapped: PlayerState[],
  fallen: PlayerState[],
  lead: PlayerState | undefined,
  leadSec: number | null,
  rows: RoundRow[]
): OutcomeInfo {
  const leadLine = lead && leadSec !== null ? `${did(lead, "Первым", "Первой")} задачу закрыл${lead.female ? "а" : ""} ${lead.shortName} · ${formatSec(leadSec)}` : "Все задачи закрыты";
  const all = joinNames(trapped);
  const gone = joinNames(fallen);
  const someLeft = fallen.length > 0;
  const leaves = `${gone} ${fallen.length > 1 ? "выбывают" : "выбывает"}.`;
  const keepGoing = "Остальные продолжают.";
  const base = { roundId, type, eliminatedIds: fallen.map((p) => p.playerId), firstDoneId: lead?.playerId ?? null, firstDoneSec: leadSec, rows };

  if (type === "success") {
    if (roundId === 1) {
      const headline = trapped.length === 0 ? "Ловушка открылась" : trapped.length === 1 ? `${all} ${trapped[0].female ? "свободна" : "свободен"}` : `${all} свободны`;
      return { ...base, headline, sub: leadLine, skippy: "Задачи закрыты! Посмотрим, кто справился быстрее всех." };
    }
    const headline = roundId === 2 ? "Вы точно\nнаш человек" : roundId === 3 ? "Прод\nзапустился" : "Замечания\nпойманы";
    const sub = roundId === 4 ? "Акты у команды. Приз получают\nвыжившие игроки." : "Команда проходит дальше\nполным составом.";
    return { ...base, headline, sub, skippy: "Все справились! Посмотрим, кто был быстрее всех." };
  }

  if (roundId === 1) {
    return {
      ...base,
      headline: "Время вышло",
      sub: someLeft ? `${all} все еще в завале созвонов` : "Задачи остались открытыми",
      skippy: "Смотрим, кто успел закрыть задачу до тайм-аута."
    };
  }
  if (roundId === 2) {
    const banned = fallen.length > 1 ? "забанены" : fallen[0]?.female ? "забанена" : "забанен";
    return {
      ...base,
      headline: someLeft ? `${gone}\n${banned}` : "Капча\nне пройдена",
      sub: someLeft ? `${leaves}\n${keepGoing}` : `Никто не выбыл.\n${keepGoing}`,
      skippy: "Капча не поддалась. Смотрим, кто успел до тайм-аута."
    };
  }
  if (roundId === 3) {
    return {
      ...base,
      headline: "Прод\nне запустился",
      sub: someLeft ? `${leaves}\n${keepGoing}` : "Серверы остались\nотключены.",
      skippy: "Прод так и не встал. Смотрим, кто успел до тайм-аута."
    };
  }
  return {
    ...base,
    headline: "Не все замечания\nперехвачены",
    sub: someLeft ? `${leaves}\nИтоги раунда — в таблице.` : "Часть замечаний дошла до заказчика.\nИтоги раунда — в таблице.",
    skippy: "Часть замечаний ушла заказчику. Смотрим, кто успел до тайм-аута."
  };
}

/** «Результаты раунда» — the time-and-points table. */
function showResults() {
  if (state.phase !== "outcome") return;
  cancel();
  state.phase = "results";
  broadcastState();
  schedule("results", () => {
    if (state.phase === "results") advanceAfterResults();
  }, RESULTS_MS);
}

function advanceAfterResults() {
  const current = state.currentRound ?? 1;
  if (current >= 4 || getAlivePlayers().length === 0) finishGame();
  else startRoute((current + 1) as RoundId);
}

/**
 * «Акты вернулись!» — the survivors take the acts back from Муляж.
 *
 * The board of the mockup always shows four nominations, so every title has a second criterion
 * for the nights when the obvious winner is missing (nobody eliminated, nobody shouted): each
 * one goes to a colleague who has no title yet.
 */
function finishGame() {
  cancel();
  const survivors = [...getAlivePlayers()].sort(
    (a, b) => b.score - a.score || a.stats.totalSec - b.stats.totalSec || a.shortName.localeCompare(b.shortName, "ru")
  );
  const awards: AwardItem[] = [];
  const taken = new Set<string>();
  const award = (title: string, pick: PlayerState[] | undefined, fallback: PlayerState[] = []) => {
    const winner = pick?.find((p) => !taken.has(p.playerId)) ?? fallback.find((p) => !taken.has(p.playerId));
    if (!winner) return;
    taken.add(winner.playerId);
    awards.push({ title, winnerName: winner.name, winnerCharacterId: winner.characterId });
  };
  const byStat = (key: "finishes" | "lastFinishes" | "shoutsCount" | "trapped" | "totalSec", list: PlayerState[] = state.players) =>
    [...list].sort((a, b) => b.stats[key] - a.stats[key] || b.score - a.score);
  const rich = [...state.players].sort((a, b) => b.score - a.score);
  award("Повелитель костылей", [...survivors].sort((a, b) => b.score - a.score), rich);
  award(
    "Официально робот",
    [...state.players]
      .filter((p) => !p.alive && p.eliminatedInRound !== null)
      .sort((a, b) => (a.eliminatedInRound ?? 99) - (b.eliminatedInRound ?? 99)),
    // nobody was banned: the colleague who fell into the traps most often
    byStat("trapped", rich.filter((p) => p.stats.trapped > 0))
  );
  // nobody shouted from the couch: the survivor who got here on the team's coat-tails
  award("Диванный тимлид", byStat("shoutsCount", state.players.filter((p) => p.stats.shoutsCount > 0)), [...survivors].sort((a, b) => a.score - b.score));
  award("Дедлайн в пятницу", byStat("lastFinishes", state.players.filter((p) => p.stats.lastFinishes > 0)), byStat("totalSec"));

  state.finale = { survivors, awards, teamScore: state.players.reduce((sum, p) => sum + p.score, 0) };
  state.phase = "finale";
  broadcastState();
  schedule("finale", () => {
    if (state.phase === "finale") showAwards();
  }, FINALE_MS);
}

/** «Доска почета» — survivors and nominations. */
function showAwards() {
  if (state.phase !== "finale") return;
  cancel();
  state.phase = "awards";
  broadcastState();
}

function resetGame(keepPlayers = true) {
  cancel();
  Object.assign(state, {
    phase: "lobby",
    paused: false,
    currentRound: null,
    roundMeta: null,
    trappedIds: [],
    playerStatuses: {},
    roundTimes: {},
    timerLeft: 0,
    timerTotal: 0,
    puzzleSeed: 0,
    introStep: 0,
    reactions: [],
    lastOutcome: null,
    finale: null
  } as Partial<GameState>);
  timesTargeted.clear();
  firstDone = null;

  if (keepPlayers) {
    state.players = state.players
      .filter((p) => !p.isBot)
      .map((p) => ({ ...freshPlayer(p.characterId, p.playerId, false), connected: p.connected }));
  } else {
    state.players = [];
    socketToPlayer.clear();
  }
  broadcastState();
}

/** The host's manual outcome: rescue everyone still playing, or end the round here. */
function forceResolve(result: RoundOutcomeType) {
  if (state.phase !== "round" || !state.currentRound) return;
  if (result === "success") {
    for (const pid of Object.keys(state.playerStatuses)) {
      if (state.playerStatuses[pid] === "failed") state.playerStatuses[pid] = "playing";
    }
    for (const p of playersOf(Object.keys(state.playerStatuses))) {
      if (state.playerStatuses[p.playerId] === "playing") finishPlayer(p);
    }
    return;
  }
  resolveRound("fail");
}

// API: QR code generator (auto-uses the public address of this request unless the host set a tunnel link)
app.get("/api/qr", async (req, res) => {
  const url = resolveJoinUrl(req);
  try {
    const dataUrl = await QRCode.toDataURL(url, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#1E3650", light: "#FFF8E6" }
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
      ack?: (resp: { ok: boolean; error?: string; spectator?: boolean }) => void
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
        ack?.({ ok: true });
        return;
      }

      if (state.phase !== "lobby") {
        ack?.({ ok: false, error: "Игра уже идет — болей за команду!", spectator: true });
        return;
      }

      const taken = state.players.find((p) => p.characterId === payload.characterId);
      if (taken) {
        if (taken.isBot || !taken.connected) {
          // Take over a bot or a disconnected slot.
          const fresh = freshPlayer(payload.characterId, playerId, false);
          state.players = state.players.map((p) => (p === taken ? fresh : p));
          bindPlayer(fresh);
          broadcastState();
          ack?.({ ok: true });
          return;
        }
        ack?.({ ok: false, error: `${charDef.shortName} уже ${did(charDef, "занят", "занята")}!` });
        return;
      }

      if (state.players.length >= MAX_PLAYERS) {
        ack?.({ ok: false, error: "Команда уже укомплектована — болей за своих!", spectator: true });
        return;
      }

      const newPlayer = freshPlayer(payload.characterId, playerId, false);
      state.players.push(newPlayer);
      bindPlayer(newPlayer);
      broadcastState();
      ack?.({ ok: true });
    }
  );

  // Auto-reconnect by saved playerId (screen unlock, network drop, page reload)
  socket.on("player:reconnect", (payload: { playerId: string }, ack?: (resp: { ok: boolean }) => void) => {
    const existing = getPlayer(payload?.playerId);
    if (existing) {
      bindPlayer(existing);
      broadcastState();
      ack?.({ ok: true });
    } else {
      ack?.({ ok: false });
    }
  });

  // Free the player's seat in the lobby so they can pick another character
  socket.on("player:leave", (payload: { playerId?: string } | undefined, ack?: (resp: { ok: boolean }) => void) => {
    if (state.phase !== "lobby") {
      ack?.({ ok: false });
      return;
    }
    const pid = socketToPlayer.get(socket.id) ?? payload?.playerId;
    const existing = getPlayer(pid);
    if (!existing || existing.isBot) {
      ack?.({ ok: false });
      return;
    }
    state.players = state.players.filter((p) => p.playerId !== existing.playerId);
    for (const [sid, mappedPid] of [...socketToPlayer.entries()]) {
      if (mappedPid === existing.playerId) socketToPlayer.delete(sid);
    }
    broadcastState();
    ack?.({ ok: true });
  });

  // A player closed the task on their phone; the team wins only when EVERYONE finishes.
  // It counts during a pause too: the timer is frozen, so nobody gains an edge — and a task
  // closed while the host talks must not be lost (the phone shows «Готово» the moment it is sent).
  socket.on("round:resolve", (payload: { result: string; seed?: number }) => {
    const pid = socketToPlayer.get(socket.id);
    if (state.phase !== "round" || !pid || state.playerStatuses[pid] !== "playing") return;
    if (payload?.seed !== undefined && payload.seed !== state.puzzleSeed) return;
    if (payload?.result === "fail" && state.currentRound === 4 && payload.seed === state.puzzleSeed) {
      state.playerStatuses[pid] = "failed";
      settlePlayers();
      return;
    }
    if (payload?.result !== "success") return;
    const player = getPlayer(pid);
    if (player) finishPlayer(player);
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
      xPercent: 8 + Math.floor(Math.random() * 62),
      createdAt: now
    };
    state.reactions.push(reaction);
    if (state.reactions.length > 6) state.reactions.shift();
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

  socket.on("host:addBots", (payload?: { count?: number; fill?: boolean }) => {
    if (state.phase !== "lobby") return;
    const takenIds = new Set(state.players.map((p) => p.characterId));
    const wanted = payload?.fill ? MAX_PLAYERS : Math.max(1, Math.min(MAX_PLAYERS, Number(payload?.count) || 1));
    let added = 0;
    for (const charDef of CHARACTERS) {
      if (added >= wanted || state.players.length >= MAX_PLAYERS) break;
      if (takenIds.has(charDef.id)) continue;
      state.players.push(freshPlayer(charDef.id, `bot-${charDef.id}`, true));
      takenIds.add(charDef.id);
      added += 1;
    }
    broadcastState();
  });

  socket.on("host:removeBots", () => {
    if (state.phase !== "lobby") return;
    state.players = state.players.filter((p) => !p.isBot);
    broadcastState();
  });

  socket.on("host:startGame", () => {
    if (state.phase !== "lobby" || state.players.length < 1) return;
    startIntro();
  });

  /** «Дальше»: the next beat of whatever is on screen (each of the two phone screens before a round is one beat). */
  socket.on("host:nextStep", () => {
    if (state.phase === "intro") {
      nextIntroStep();
    } else if (state.phase === "route" && state.currentRound) {
      startBrief(state.currentRound);
    } else if (state.phase === "brief" && state.currentRound) {
      startRules(state.currentRound);
    } else if (state.phase === "rules" && state.currentRound) {
      startRound(state.currentRound);
    } else if (state.phase === "outcome") {
      showResults();
    } else if (state.phase === "results") {
      advanceAfterResults();
    } else if (state.phase === "finale") {
      showAwards();
    }
  });

  // No time for the story tonight: straight from the intro to the first route board.
  socket.on("host:skipIntro", () => {
    if (state.phase === "intro") startRoute(1);
  });

  // «Выключить звук» can come from the TV drawer or the /control page; the TV tab obeys.
  socket.on("host:setMuted", (muted: boolean) => {
    state.hostMuted = Boolean(muted);
    broadcastState();
  });

  socket.on("host:togglePause", () => {
    if (state.phase !== "round") return;
    if (state.paused) {
      pausedMs += Date.now() - pausedAt;
      state.paused = false;
    } else {
      pausedAt = Date.now();
      state.paused = true;
    }
    broadcastState();
  });

  // Skip the countdown for a frozen phone: one second left.
  socket.on("host:skipTimer", () => {
    if (state.phase !== "round") return;
    const remaining = state.timerTotal - elapsedSec();
    if (remaining > 1) clockStartedAt -= (remaining - 1) * 1000;
    state.timerLeft = 1;
    broadcastState();
  });

  socket.on("host:forceResolve", (result: string) => {
    if (result === "success" || result === "fail") forceResolve(result);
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

// SPA fallback for /host, /play, /control
app.get("*", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(path.join(distDir, "index.html"));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n🎮 «Охота за актами ФГИС ТП» запущена!`);
  console.log(`📺 Главный экран (TV):  http://localhost:${PORT}/host`);
  console.log(`🎛️  Пульт ведущего:     http://localhost:${PORT}/control`);
  console.log(`📱 Телефон игрока:      ${state.joinUrl || lanJoinUrl}\n`);
});
