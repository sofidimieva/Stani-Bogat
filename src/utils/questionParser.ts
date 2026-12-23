import type { AnswerKey, SavedGame, TriviaQuestion } from '../types/game';

export interface ParseResult {
  questions: TriviaQuestion[];
  warnings: string[];
}

const OPTION_LETTERS: AnswerKey[] = ['A', 'B', 'C', 'D'];

const CYRILLIC_TO_LATIN_OPTION: Record<string, AnswerKey> = {
  A: 'A',
  А: 'A',
  B: 'B',
  Б: 'B',
  В: 'B',
  C: 'C',
  С: 'C',
  Г: 'D',
  D: 'D',
  Д: 'D',
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function stripCorrectMarkers(raw: string): { clean: string; isCorrect: boolean } {
  let text = raw.trim();
  let isCorrect = false;

  // Leading asterisk or check
  if (/^(\*+|✓|✔|\[x\]|\(x\))\s*/i.test(text)) {
    isCorrect = true;
    text = text.replace(/^(\*+|✓|✔|\[x\]|\(x\))\s*/i, '').trim();
  }

  // Trailing asterisk, [x], (x), check
  if (/\s*(\*+|\[x\]|\(x\)|✓|✔)\s*$/i.test(text)) {
    isCorrect = true;
    text = text.replace(/\s*(\*+|\[x\]|\(x\)|✓|✔)\s*$/i, '').trim();
  }

  return { clean: text, isCorrect };
}

/**
 * Parses bulk-imported numbered questions with 4 options and * / [x] correct markers.
 * Supports Latin (A/B/C/D) and Cyrillic (А/Б/В/Г) prefixes, blank lines between blocks,
 * and leading or trailing markers.
 */
export function parseBulkQuestions(rawText: string, startLevel = 1): ParseResult {
  const warnings: string[] = [];
  const questions: TriviaQuestion[] = [];

  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return { questions: [], warnings: ['Полето за импорт е празно.'] };
  }

  // Split lines and group into blocks whenever we see a numbered question line
  const lines = normalized.split('\n').map((l) => l.trim());

  interface DraftBlock {
    questionLines: string[];
    options: Array<{ letterHint: AnswerKey | null; text: string; isCorrect: boolean }>;
  }

  const blocks: DraftBlock[] = [];
  let current: DraftBlock | null = null;

  const questionStartRe = /^(?:въпрос\s+|q\s*)?\d+\s*[.):\-–]\s*(.+)$/i;
  const optionLineRe = /^(?:(\*|✓|✔|\[x\]|\(x\))\s*)?([A-DАБВГД])\s*[.):\-–]\s*(.+)$/i;
  const bulletOptionRe = /^(?:(\*|✓|✔|\[x\]|\(x\))\s*)?[-•]\s*(.+)$/i;

  for (const line of lines) {
    if (!line) {
      if (current && current.options.length >= 4) {
        blocks.push(current);
        current = null;
      }
      continue;
    }

    const qMatch = line.match(questionStartRe);
    if (qMatch) {
      if (current && (current.questionLines.length > 0 || current.options.length > 0)) {
        blocks.push(current);
      }
      current = { questionLines: [qMatch[1].trim()], options: [] };
      continue;
    }

    const optMatch = line.match(optionLineRe);
    if (optMatch && current) {
      const leadMarker = Boolean(optMatch[1]);
      const rawLetter = optMatch[2].toUpperCase();
      const letterHint = CYRILLIC_TO_LATIN_OPTION[rawLetter] ?? null;
      const { clean, isCorrect } = stripCorrectMarkers(optMatch[3]);
      current.options.push({
        letterHint,
        text: clean,
        isCorrect: leadMarker || isCorrect,
      });
      continue;
    }

    const bulletMatch = line.match(bulletOptionRe);
    if (bulletMatch && current) {
      const leadMarker = Boolean(bulletMatch[1]);
      const { clean, isCorrect } = stripCorrectMarkers(bulletMatch[2]);
      current.options.push({
        letterHint: null,
        text: clean,
        isCorrect: leadMarker || isCorrect,
      });
      continue;
    }

    // Fallback: if we have no current block yet, start one
    if (!current) {
      current = { questionLines: [line], options: [] };
    } else if (current.options.length === 0) {
      current.questionLines.push(line);
    } else if (current.options.length < 4) {
      // Treat unprefixed line following options as an option line
      const { clean, isCorrect } = stripCorrectMarkers(line);
      current.options.push({ letterHint: null, text: clean, isCorrect });
    }
  }

  if (current && (current.questionLines.length > 0 || current.options.length > 0)) {
    blocks.push(current);
  }

  blocks.forEach((block, index) => {
    const qText = block.questionLines.join(' ').trim();
    const opts: Record<AnswerKey, string> = { A: '', B: '', C: '', D: '' };
    let correct: AnswerKey | null = null;

    block.options.slice(0, 4).forEach((opt, optIdx) => {
      const key =
        opt.letterHint && !opts[opt.letterHint]
          ? opt.letterHint
          : OPTION_LETTERS[optIdx];
      opts[key] = opt.text;
      if (opt.isCorrect && !correct) {
        correct = key;
      }
    });

    const displayIndex = index + 1;
    if (!qText) {
      warnings.push(`Въпрос #${displayIndex}: липсва текст на въпроса.`);
      return;
    }

    const missingOpts = OPTION_LETTERS.filter((k) => !opts[k]);
    if (missingOpts.length > 0) {
      warnings.push(
        `Въпрос #${displayIndex}: липсват отговори (${missingOpts.join(', ')}).`
      );
    }

    if (!correct) {
      warnings.push(
        `Въпрос #${displayIndex}: няма маркиран верен отговор (* или [x]) — зададен е A по подразбиране.`
      );
      correct = 'A';
    }

    const level = Math.min(15, startLevel + index);
    questions.push({
      id: makeId(`imp-${level}`),
      level,
      category: 'Обща култура',
      text: qText,
      options: opts,
      correct,
    });
  });

  if (questions.length === 0 && warnings.length === 0) {
    warnings.push(
      'Не бяха открити валидни въпроси. Използвайте номериран списък с 4 отговора и * или [x].'
    );
  }

  return { questions, warnings };
}

export function createEmptyQuestion(level: number): TriviaQuestion {
  return {
    id: makeId(`q-${level}`),
    level: Math.min(15, Math.max(1, level)),
    category: 'Обща култура',
    text: '',
    options: { A: '', B: '', C: '', D: '' },
    correct: 'A',
  };
}

export function exportGameAsJson(game: SavedGame): string {
  return JSON.stringify(
    {
      name: game.name,
      questions: game.questions.map((q, idx) => ({
        id: q.id,
        level: idx + 1,
        category: q.category || 'Обща култура',
        text: q.text,
        options: q.options,
        correct: q.correct,
        ...(q.fact ? { fact: q.fact } : {}),
      })),
    },
    null,
    2
  );
}

export function importGameFromJson(
  jsonText: string
): { game: SavedGame | null; error: string | null } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SavedGame> | TriviaQuestion[];
    const rawList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
        ? parsed.questions
        : null;

    if (!rawList || rawList.length === 0) {
      return {
        game: null,
        error: 'JSON файлът трябва да съдържа масив „questions“ с поне 1 въпрос.',
      };
    }

    const questions: TriviaQuestion[] = rawList.map((item, idx) => {
      const opts = item.options ?? { A: '', B: '', C: '', D: '' };
      const correct: AnswerKey =
        item.correct === 'A' ||
        item.correct === 'B' ||
        item.correct === 'C' ||
        item.correct === 'D'
          ? item.correct
          : 'A';

      return {
        id: typeof item.id === 'string' && item.id ? item.id : makeId(`json-${idx + 1}`),
        level: Math.min(15, Math.max(1, idx + 1)),
        category: typeof item.category === 'string' ? item.category : 'Обща култура',
        text: typeof item.text === 'string' ? item.text : '',
        options: {
          A: String(opts.A ?? ''),
          B: String(opts.B ?? ''),
          C: String(opts.C ?? ''),
          D: String(opts.D ?? ''),
        },
        correct,
        ...(typeof item.fact === 'string' && item.fact ? { fact: item.fact } : {}),
      };
    });

    const now = new Date().toISOString();
    const gameName =
      !Array.isArray(parsed) && typeof parsed?.name === 'string' && parsed.name.trim()
        ? parsed.name.trim()
        : 'Импортирана игра';

    return {
      game: {
        id: makeId('game'),
        name: gameName,
        createdAt: now,
        updatedAt: now,
        questions,
      },
      error: null,
    };
  } catch {
    return {
      game: null,
      error: 'Невалиден JSON формат. Проверете синтаксиса на файла.',
    };
  }
}

export const BULK_IMPORT_SAMPLE = `1. Кой български владетел сключва 30-годишния мирен договор с Византия през 815 година?
A) Хан Крум
*B) Хан Омуртаг
C) Княз Борис I
D) Хан Тервел

2. Коя е столицата на Австралия?
A) Сидни
B) Мелбърн
C) Канбера [x]
D) Бризбейн

3. Кой химичен елемент има символ O?
A) Злато
*B) Кислород
C) Водород
D) Олово`;
