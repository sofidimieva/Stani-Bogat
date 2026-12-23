import { buildGameQuestions, QUESTION_BANK } from '../data/questions';
import type { PersistedStats, SavedGame, TriviaQuestion } from '../types/game';

const STATS_STORAGE_KEY = 'stani_bogat_stats_v1';
export const GAMES_STORAGE_KEY = 'stani_bogat_games';

const DEFAULT_STATS: PersistedStats = {
  bestPrize: 0,
  gamesPlayed: 0,
  wins: 0,
  muted: false,
  lastQuestionIds: [],
};

export function loadStats(): PersistedStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PersistedStats>;
    return {
      bestPrize: typeof parsed.bestPrize === 'number' ? parsed.bestPrize : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      muted: Boolean(parsed.muted),
      lastQuestionIds: Array.isArray(parsed.lastQuestionIds)
        ? parsed.lastQuestionIds.slice(-30)
        : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: PersistedStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private mode failures gracefully.
  }
}

export function createDefaultSavedGame(): SavedGame {
  const now = new Date().toISOString();
  // Ensure the iconic Stitch question (q8-1) is included in the default 15-question deck
  const deck: TriviaQuestion[] = buildGameQuestions().map((q) => {
    if (q.level === 8) {
      return QUESTION_BANK.find((item) => item.id === 'q8-1') ?? q;
    }
    return q;
  });

  return {
    id: 'default-classic-15',
    name: 'Класическа игра (15 въпроса)',
    createdAt: now,
    updatedAt: now,
    questions: deck,
  };
}

export function loadSavedGames(): SavedGame[] {
  if (typeof window === 'undefined') return [createDefaultSavedGame()];
  try {
    const raw = window.localStorage.getItem(GAMES_STORAGE_KEY);
    if (!raw) {
      const initial = [createDefaultSavedGame()];
      saveSavedGames(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = [createDefaultSavedGame()];
      saveSavedGames(initial);
      return initial;
    }
    return parsed as SavedGame[];
  } catch {
    return [createDefaultSavedGame()];
  }
}

export function saveSavedGames(games: SavedGame[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(games));
  } catch {
    // Ignore quota errors gracefully.
  }
}
