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
  roleTitle: string;
  photoUrl: string;
  accent: string;
  bio: string;
}

export interface PlayerState {
  playerId: string;
  characterId: CharacterId;
  name: string;
  shortName: string;
  photoUrl: string;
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

export interface RoundMeta {
  id: RoundId;
  title: string;
  subtitle: string;
  durationSec: number;
  hostPrompt: string;
  mulyazhTaunt: string;
}

export interface LiveReaction {
  id: string;
  senderName: string;
  senderPhoto: string;
  text: string;
  xPercent: number;
  createdAt: number;
}

export interface OutcomeInfo {
  roundId: RoundId;
  type: "success" | "fail" | "betrayal";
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
  winnerPhoto: string;
  reason: string;
}

export interface FinaleInfo {
  ending: "perfect" | "chaotic" | "betrayal";
  headline: string;
  description: string;
  survivors: PlayerState[];
  awards: AwardItem[];
}

export interface RoundLiveProgress {
  // Round 1: runaway close clicks (0..3)
  r1Clicks: number;
  // Round 2: selected captcha tiles
  r2SelectedCount: number;
  // Round 3: current calculator value (target 13)
  r3Value: number;
  // Round 4: scroll percentage (0..100)
  r4ScrollPct: number;
}

export interface GameState {
  phase: GamePhase;
  paused: boolean;
  currentRound: RoundId | null;
  roundMeta: RoundMeta | null;
  deciderId: string | null;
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
