export type AnswerKey = 'A' | 'B' | 'C' | 'D';

export type AppScreen = 'START' | 'EDITOR' | 'LOBBY' | 'GAME';

export type GamePhase =
  | 'PLAYING'
  | 'LOCKED'
  | 'REVEAL_CORRECT'
  | 'REVEAL_WRONG'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'WALK_AWAY';

export type LifelineKey = 'fiftyFifty' | 'audience' | 'phone' | 'pause';

export interface TriviaQuestion {
  id: string;
  level: number;
  category: string;
  text: string;
  options: Record<AnswerKey, string>;
  correct: AnswerKey;
  fact?: string;
}

export interface SavedGame {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  questions: TriviaQuestion[];
}

export interface LadderTier {
  level: number;
  amount: number;
  label: string;
  isSafeHaven: boolean;
}

export interface AudiencePoll {
  percentages: Record<AnswerKey, number>;
}

export interface PersistedStats {
  bestPrize: number;
  gamesPlayed: number;
  wins: number;
  muted: boolean;
  lastQuestionIds: string[];
}
