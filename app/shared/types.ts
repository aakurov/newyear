export type CharacterId =
  | "nikita"
  | "lesha"
  | "denis"
  | "dima"
  | "irina"
  | "andrey"
  | "tatyana"
  | "maks";

export interface CharacterDef {
  id: CharacterId;
  name: string;
  shortName: string;
  /** Accusative of `shortName` («кого?») for phrases like «спаси Дениса» */
  accName: string;
  /** Grammatical gender, for verb forms («поймал / поймала») */
  female: boolean;
  /** v3 illustrated cartoon portrait (small WebP, < 20 KB) */
  portraitUrl: string;
  /** Real photo — kept with the roster, not shown in the game */
  photoUrl: string;
}

export interface PlayerState {
  playerId: string;
  characterId: CharacterId;
  name: string;
  shortName: string;
  accName: string;
  female: boolean;
  portraitUrl: string;
  alive: boolean;
  connected: boolean;
  isBot: boolean;
  eliminatedInRound: number | null;
  eliminatedReason: string | null;
  /** Points over the whole game (100 for a closed task + 10 per full second to spare). */
  score: number;
  stats: {
    /** Tasks finished before the timer */
    finishes: number;
    /** Rounds finished last among those who finished */
    lastFinishes: number;
    shoutsCount: number;
    /** How often the colleague ended up in Mr. Mulyazh's trap */
    trapped: number;
    /** Summed task time over the game, in seconds */
    totalSec: number;
  };
}

export type GamePhase =
  | "lobby"
  | "intro"
  | "route"
  /** «Что сделал Муляж» on the phones before a round; «К правилам» shows the rules early. */
  | "brief"
  /** «Ожидание старта»: the rules and the common 10-second countdown */
  | "rules"
  | "round"
  | "outcome"
  | "results"
  | "finale"
  | "awards";

export type RoundId = 1 | 2 | 3 | 4;

export type RoundOutcomeType = "success" | "fail";

export interface RoundMeta {
  id: RoundId;
  /** TV title («Завал созвонов») */
  title: string;
  /** Short name on the route board («Созвоны») */
  short: string;
  durationSec: number;
  /** Title of the mini-game on the phone */
  phoneTitle: string;
  skippyStart: string;
  skippyMid: string;
}

export interface LiveReaction {
  id: string;
  senderName: string;
  /** Character of the sender; null for anonymous audience shouts */
  senderCharacterId: CharacterId | null;
  text: string;
  xPercent: number;
  createdAt: number;
}

export type RoundStatus = "playing" | "done" | "failed";

/** One line of the round table: a player's time, points and place. */
export interface RoundRow {
  playerId: string;
  /** Seconds the task took; null when the timer ran out */
  timeSec: number | null;
  points: number;
  /** 1-based place among those who finished; null when not finished */
  place: number | null;
  /** The player was eliminated by this round */
  eliminated: boolean;
}

export interface OutcomeInfo {
  roundId: RoundId;
  type: RoundOutcomeType;
  /** TV headline of the outcome card («Леша и Дима свободны») */
  headline: string;
  sub: string;
  skippy: string;
  /** Players eliminated by this round, in trap order */
  eliminatedIds: string[];
  firstDoneId: string | null;
  firstDoneSec: number | null;
  /** Everyone who played the round, fastest first */
  rows: RoundRow[];
}

export interface AwardItem {
  title: string;
  criterion: string;
  winnerName: string;
  winnerCharacterId: CharacterId | null;
}

export interface FinaleInfo {
  survivors: PlayerState[];
  awards: AwardItem[];
  /** Sum of every player's points */
  teamScore: number;
}

export interface GameState {
  phase: GamePhase;
  paused: boolean;
  currentRound: RoundId | null;
  roundMeta: RoundMeta | null;
  /** Players in Муляж's trap this round (2 when 4+ are alive, else 1); picked when the route board opens */
  trappedIds: string[];
  /** Everyone alive plays; this is how far they are. */
  playerStatuses: Record<string, RoundStatus>;
  /** Seconds each finished player needed (one decimal) */
  roundTimes: Record<string, number>;
  timerLeft: number;
  timerTotal: number;
  /** Changes every round: the instance of the mini-game (a phone mounts its task by it, a result is tagged with it) */
  puzzleSeed: number;
  introStep: number;
  players: PlayerState[];
  reactions: LiveReaction[];
  lastOutcome: OutcomeInfo | null;
  finale: FinaleInfo | null;
  joinUrl: string;
  /** The host turned the sound cues off (set from the TV or the /control page) */
  hostMuted: boolean;
}
