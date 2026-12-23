import type { AnswerKey, AudiencePoll, TriviaQuestion } from '../types/game';

const ALL_KEYS: AnswerKey[] = ['A', 'B', 'C', 'D'];

export function generateAudiencePoll(
  question: TriviaQuestion,
  eliminated: AnswerKey[]
): AudiencePoll {
  const active = ALL_KEYS.filter((k) => !eliminated.includes(k));
  const percentages: Record<AnswerKey, number> = { A: 0, B: 0, C: 0, D: 0 };

  // Higher confidence on early levels, more split on late levels
  const difficultyFactor = (question.level - 1) / 14;
  const minCorrect = eliminated.length > 0 ? 52 - difficultyFactor * 16 : 42 - difficultyFactor * 14;
  const maxCorrect = eliminated.length > 0 ? 84 - difficultyFactor * 18 : 78 - difficultyFactor * 26;

  // Slight realistic chance audience favors a close runner-up on levels 13-15
  const audienceMistake = question.level >= 13 && Math.random() < 0.2;
  const wrongActive = active.filter((k) => k !== question.correct);
  const topKey =
    audienceMistake && wrongActive.length > 0
      ? wrongActive[Math.floor(Math.random() * wrongActive.length)]
      : question.correct;

  const topShare = Math.round(minCorrect + Math.random() * (maxCorrect - minCorrect));
  percentages[topKey] = topShare;

  const remainingKeys = active.filter((k) => k !== topKey);
  let remainingPct = 100 - topShare;

  remainingKeys.forEach((key, idx) => {
    if (idx === remainingKeys.length - 1) {
      percentages[key] = Math.max(0, remainingPct);
    } else {
      const slice = Math.max(1, Math.round(remainingPct * (0.3 + Math.random() * 0.4)));
      const clamped = Math.min(slice, remainingPct - (remainingKeys.length - 1 - idx));
      percentages[key] = clamped;
      remainingPct -= clamped;
    }
  });

  return { percentages };
}
