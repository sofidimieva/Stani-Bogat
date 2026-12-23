import type { LadderTier } from '../types/game';

export const MONEY_LADDER: LadderTier[] = [
  { level: 1, amount: 100, label: '100 лв.', isSafeHaven: false },
  { level: 2, amount: 200, label: '200 лв.', isSafeHaven: false },
  { level: 3, amount: 300, label: '300 лв.', isSafeHaven: false },
  { level: 4, amount: 400, label: '400 лв.', isSafeHaven: false },
  { level: 5, amount: 500, label: '500 лв.', isSafeHaven: true },
  { level: 6, amount: 1000, label: '1 000 лв.', isSafeHaven: false },
  { level: 7, amount: 1500, label: '1 500 лв.', isSafeHaven: false },
  { level: 8, amount: 2000, label: '2 000 лв.', isSafeHaven: false },
  { level: 9, amount: 2500, label: '2 500 лв.', isSafeHaven: false },
  { level: 10, amount: 5000, label: '5 000 лв.', isSafeHaven: true },
  { level: 11, amount: 10000, label: '10 000 лв.', isSafeHaven: false },
  { level: 12, amount: 20000, label: '20 000 лв.', isSafeHaven: false },
  { level: 13, amount: 30000, label: '30 000 лв.', isSafeHaven: false },
  { level: 14, amount: 50000, label: '50 000 лв.', isSafeHaven: false },
  { level: 15, amount: 100000, label: '100 000 лв.', isSafeHaven: true },
];

export const LADDER_DESCENDING: LadderTier[] = [...MONEY_LADDER].reverse();

export function getTierByLevel(level: number): LadderTier {
  return MONEY_LADDER[level - 1] ?? MONEY_LADDER[0];
}

export function getGuaranteedPrize(answeredCorrectlyCount: number): LadderTier | null {
  if (answeredCorrectlyCount >= 15) return MONEY_LADDER[14];
  if (answeredCorrectlyCount >= 10) return MONEY_LADDER[9];
  if (answeredCorrectlyCount >= 5) return MONEY_LADDER[4];
  return null;
}

export function formatLeva(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} лв.`;
}
