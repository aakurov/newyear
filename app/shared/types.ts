export type CharacterId =
  | "nikita"
  | "lesha"
  | "denis"
  | "dima"
  | "irina"
  | "andrey"
  | "tatyana"
  | "maks";

export type SpritePose = "idle" | "panic" | "solve" | "victory";

export interface CharacterDef {
  id: CharacterId;
  name: string;
  shortName: string;
  /** Accusative of `shortName` («кого?») for phrases like «слить Дениса» */
  accName: string;
  /** Grammatical gender, for verb forms («поймал / поймала») */
  female: boolean;
  roleTitle: string;
  /** v3 illustrated cartoon portrait (small PNG, < 25 KB) */
  portraitUrl: string;
  /** Real photo — last-resort fallback only */
  photoUrl: string;
  accent: string;
  bio: string;
}

export interface PlayerState {
  playerId: string;
  characterId: CharacterId;
  name: string;
  shortName: string;
  accName: string;
  female: boolean;
  photoUrl: string;
  portraitUrl: string;
  accent: string;
  alive: boolean;
  connected: boolean;
  isBot: boolean;
  eliminatedInRound: number | null;
  eliminatedReason: string | null;
  wasDecider: boolean;
  stats: {
    savedCount: number;
    betrayedCount: number;
    shoutsCount: number;
  };
}

export type GamePhase = "lobby" | "intro" | "map" | "round" | "outcome" | "finale";

export type RoundId = 1 | 2 | 3 | 4;

export type RoundResult = "success" | "fail" | "betrayal";

export interface RoundMeta {
  id: RoundId;
  title: string;
  place: string;
  subtitle: string;
  durationSec: number;
  hostPrompt: string;
  mulyazhTaunt: string;
  /** Background art for the round stage */
  bgUrl: string;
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

export interface OutcomeInfo {
  roundId: RoundId;
  type: RoundResult;
  headline: string;
  description: string;
  eliminatedPlayerId: string | null;
  eliminatedPlayerName: string | null;
  deciderName: string;
}

export interface AwardItem {
  title: string;
  emoji: string;
  winnerName: string;
  winnerCharacterId: CharacterId | null;
  reason: string;
}

export interface FinaleInfo {
  ending: "perfect" | "chaotic" | "betrayal";
  headline: string;
  description: string;
  survivors: PlayerState[];
  awards: AwardItem[];
}

/** Live telemetry mirrored from the decider's phone onto the big screen. */
export interface RoundLiveProgress {
  // Round 1: real blue [×] catches (0..3) and fake grey crosses hit
  r1Clicks: number;
  r1Fakes: number;
  // Round 2: selected captcha tile ids and failed checks
  r2Selected: string[];
  r2Tries: number;
  // Round 3: calculator value, button taps and ×2 overflow resets
  r3Value: number;
  r3Taps: number;
  r3Resets: number;
  // Round 4: scroll percentage (0..100) and footnote traps hit
  r4ScrollPct: number;
  r4Traps: number;
}

export type ActiveRoundStatus = "playing" | "done" | "failed";

export interface GameState {
  phase: GamePhase;
  paused: boolean;
  currentRound: RoundId | null;
  roundMeta: RoundMeta | null;
  deciderId: string | null;
  /** All alive players playing the mini-game simultaneously (everyone except the trapped colleagues). */
  activePlayerIds: string[];
  /** Per-player completion status for the current round. */
  playerStatuses: Record<string, ActiveRoundStatus>;
  target1Id: string | null;
  target2Id: string | null;
  timerLeft: number;
  timerTotal: number;
  introStep: number;
  players: PlayerState[];
  reactions: LiveReaction[];
  liveProgress: RoundLiveProgress;
  lastOutcome: OutcomeInfo | null;
  finale: FinaleInfo | null;
  joinUrl: string;
}

export const EMPTY_PROGRESS: RoundLiveProgress = {
  r1Clicks: 0,
  r1Fakes: 0,
  r2Selected: [],
  r2Tries: 0,
  r3Value: 0,
  r3Taps: 0,
  r3Resets: 0,
  r4ScrollPct: 0,
  r4Traps: 0
};
