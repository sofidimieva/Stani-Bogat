import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  ListChecks,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { getTierByLevel } from '../data/ladder';
import type { AnswerKey, SavedGame, TriviaQuestion } from '../types/game';
import {
  BULK_IMPORT_SAMPLE,
  createEmptyQuestion,
  exportGameAsJson,
  importGameFromJson,
  parseBulkQuestions,
} from '../utils/questionParser';

interface GameEditorScreenProps {
  games: SavedGame[];
  selectedGameId: string;
  onSelectGame: (gameId: string) => void;
  onSaveGame: (game: SavedGame) => void;
  onDeleteGame: (gameId: string) => void;
  onOpenLobby: (game: SavedGame) => void;
  onBack: () => void;
}

const OPTION_KEYS: AnswerKey[] = ['A', 'B', 'C', 'D'];

export function GameEditorScreen({
  games,
  selectedGameId,
  onSelectGame,
  onSaveGame,
  onDeleteGame,
  onOpenLobby,
  onBack,
}: GameEditorScreenProps) {
  // Start directly on the clean landscape "paste list" step when importing/creating a new game
  const [step, setStep] = useState<'PASTE' | 'CARDS'>('PASTE');
  const [isExistingGame, setIsExistingGame] = useState<boolean>(false);
  const [draftId, setDraftId] = useState<string>(() => `game-${Date.now().toString(36)}`);
  const [draftName, setDraftName] = useState<string>(() => `Игра ${games.length + 1}`);
  const [rawListText, setRawListText] = useState<string>('');
  const [draftQuestions, setDraftQuestions] = useState<TriviaQuestion[]>([]);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
    details?: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleStartNewImport = () => {
    setDraftId(`game-${Date.now().toString(36)}`);
    setDraftName(`Игра ${games.length + 1}`);
    setIsExistingGame(false);
    setRawListText('');
    setDraftQuestions([]);
    setFeedback(null);
    setStep('PASTE');
  };

  const handleOpenSavedForEdit = (game: SavedGame) => {
    onSelectGame(game.id);
    setDraftId(game.id);
    setDraftName(game.name);
    setIsExistingGame(true);
    setDraftQuestions(game.questions.map((q) => ({ ...q, options: { ...q.options } })));
    setFeedback(null);
    setStep('CARDS');
  };

  const handleParseList = () => {
    const { questions, warnings } = parseBulkQuestions(rawListText, 1);
    if (questions.length === 0) {
      setFeedback({
        type: 'error',
        text: warnings[0] ?? 'Не бяха открити валидни въпроси в списъка.',
      });
      return;
    }

    setDraftQuestions(questions);
    setStep('CARDS');
    setFeedback({
      type: warnings.length > 0 ? 'warning' : 'success',
      text: `Парсирани са ${questions.length} въпроса. Прегледайте ги и натиснете „Създай игра“.`,
      details: warnings.length > 0 ? warnings : undefined,
    });
  };

  const buildCurrentGameObject = (questions: TriviaQuestion[]): SavedGame => {
    const now = new Date().toISOString();
    const existing = games.find((g) => g.id === draftId);
    return {
      id: draftId,
      name: draftName.trim() || `Игра ${games.length + 1}`,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      questions: questions.map((q, idx) => ({
        ...q,
        level: Math.min(15, idx + 1),
      })),
    };
  };

  const handleCreateGame = () => {
    const cleaned = draftQuestions.filter((q) => q.text.trim().length > 0);
    if (cleaned.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Добавете поне един въпрос с текст, преди да създадете играта.',
      });
      return;
    }

    const created = buildCurrentGameObject(cleaned);
    onSaveGame(created);
    onSelectGame(created.id);
    onOpenLobby(created);
  };

  const handleExportJson = () => {
    const gameObj = buildCurrentGameObject(draftQuestions);
    const json = exportGameAsJson(gameObj);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeFileName = (gameObj.name || 'stani-bogat-game')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_-]+/gu, '-');
    link.download = `${safeFileName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({
      type: 'success',
      text: `Експортиран е JSON файл за „${gameObj.name}“.`,
    });
  };

  const handleJsonFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const { game, error } = importGameFromJson(content);
      if (error || !game) {
        setFeedback({ type: 'error', text: error ?? 'Грешка при импорт на JSON.' });
        return;
      }
      setDraftId(game.id);
      setDraftName(game.name);
      setIsExistingGame(false);
      setDraftQuestions(game.questions);
      setStep('CARDS');
      setFeedback({
        type: 'success',
        text: `Заредени са ${game.questions.length} въпроса от JSON. Натиснете „Създай игра“, за да ги запазите.`,
      });
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  };

  const updateQuestionText = (idx: number, text: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, text } : q))
    );
  };

  const updateOptionText = (idx: number, key: AnswerKey, value: string) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) =>
        i === idx ? { ...q, options: { ...q.options, [key]: value } } : q
      )
    );
  };

  const setCorrectOption = (idx: number, key: AnswerKey) => {
    setDraftQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, correct: key } : q))
    );
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draftQuestions.length) return;
    setDraftQuestions((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next.map((q, i) => ({ ...q, level: Math.min(15, i + 1) }));
    });
  };

  const deleteQuestion = (idx: number) => {
    setDraftQuestions((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((q, i) => ({ ...q, level: Math.min(15, i + 1) }))
    );
  };

  const handleAddQuestion = () => {
    setDraftQuestions((prev) => [...prev, createEmptyQuestion(prev.length + 1)]);
  };

  const handleDeleteSavedGame = (game: SavedGame) => {
    onDeleteGame(game.id);
    if (game.id === draftId) {
      handleStartNewImport();
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden studio-backdrop text-dark-on-surface p-4 sm:p-5 flex flex-col gap-4">
      {/* Compact Landscape Header */}
      <header className="w-full max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-tv-silver/25 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-dark-surface-container border border-tv-silver/35 text-[13px] font-medium text-tv-silver hover:text-gold hover:border-gold/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Начало</span>
          </button>
          <img
            src="/assets/aistudio/Gemini_Generated_Image_4f54a57c1431536c_57b6f65e.jpeg"
            alt="Лого на Стани богат — 16 А"
            className="w-10 h-10 rounded-full object-contain bg-[#060C30] border border-gold/60 shrink-0"
          />
          <h1 className="font-headline font-bold text-[20px] sm:text-[24px] text-on-tv-blue">
            {step === 'PASTE'
              ? 'Импорт на списък с въпроси'
              : isExistingGame
                ? 'Редакция на игра'
                : 'Преглед на въпросите'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleJsonFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-tv-silver/40 text-[13px] font-semibold text-tv-silver hover:text-white hover:border-gold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Импорт JSON</span>
          </button>

          {step === 'CARDS' && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-tv-silver/40 text-[13px] font-semibold text-tv-silver hover:text-white hover:border-gold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Експорт JSON</span>
              </button>
              <button
                type="button"
                onClick={handleCreateGame}
                className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-gold text-on-gold font-headline font-bold text-[14px] hover:bg-on-gold-container transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_24px_rgba(233,195,73,0.28)]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{isExistingGame ? 'Запази и играй' : 'Създай игра'}</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main 12-Col Landscape Workspace */}
      <div className="w-full max-w-[1440px] mx-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left column: Saved games list */}
        <aside className="lg:col-span-3 min-h-0 rounded-[20px] bg-dark-surface-container/80 border border-tv-silver/25 p-4 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <h2 className="font-headline font-bold text-[16px] text-on-tv-blue">
              Запазени игри
            </h2>
            <button
              type="button"
              onClick={handleStartNewImport}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-tv-blue-bright border border-tv-silver/40 text-[12px] font-semibold text-on-tv-blue hover:border-gold hover:text-gold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Нова игра</span>
            </button>
          </div>

          <ul className="flex flex-col gap-2 overflow-y-auto pr-1 flex-1 min-h-0">
            {games.map((game) => {
              const isSelected = isExistingGame && game.id === draftId;
              const isDefaultActive =
                !isExistingGame && game.id === selectedGameId && step === 'PASTE';
              return (
                <li
                  key={game.id}
                  className={`rounded-[14px] border p-3 transition-colors shrink-0 ${
                    isSelected || isDefaultActive
                      ? 'bg-tv-blue/75 border-gold/60'
                      : 'bg-dark-surface-container-low/70 border-tv-silver/20 hover:border-tv-silver/45'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenSavedForEdit(game)}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="font-title font-semibold text-[14px] text-on-tv-blue truncate">
                      {game.name}
                    </div>
                    <div className="text-[12px] text-tv-silver mt-0.5 tabular-nums">
                      {game.questions.length} въпроса
                    </div>
                  </button>
                  <div className="flex items-center gap-2 mt-2.5 pt-2 border-t border-tv-silver/15">
                    <button
                      type="button"
                      onClick={() => onOpenLobby(game)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full bg-gold/15 border border-gold/50 text-[12px] font-semibold text-gold hover:bg-gold hover:text-on-gold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                      <span>Играй</span>
                    </button>
                    {games.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedGame(game)}
                        aria-label={`Изтрий ${game.name}`}
                        className="w-8 h-8 rounded-full border border-tv-silver/25 text-tv-silver hover:text-red-300 hover:border-red-400/60 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Right 9-col main area: Step 1 (Paste List) OR Step 2 (Parsed Cards + Create Game) */}
        <main className="lg:col-span-9 min-h-0 flex flex-col gap-3.5 overflow-hidden">
          {step === 'PASTE' ? (
            <section className="flex-1 min-h-0 rounded-[20px] bg-dark-surface-container/80 border border-tv-silver/25 p-5 flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <p className="text-[14px] text-tv-silver">
                  Поставете списъка с номерирани въпроси, 4 отговора и маркер{' '}
                  <span className="font-mono text-gold">*</span> или{' '}
                  <span className="font-mono text-gold">[x]</span> за верния отговор.
                </p>
                <button
                  type="button"
                  onClick={() => setRawListText(BULK_IMPORT_SAMPLE)}
                  className="text-[13px] font-semibold text-gold hover:underline cursor-pointer whitespace-nowrap"
                >
                  Зареди примерен списък
                </button>
              </div>

              {feedback && feedback.type === 'error' && (
                <div className="rounded-[12px] px-4 py-2.5 text-[13px] border bg-red-950/60 border-red-400/50 text-red-200 shrink-0">
                  {feedback.text}
                </div>
              )}

              <textarea
                value={rawListText}
                onChange={(e) => setRawListText(e.target.value)}
                placeholder={BULK_IMPORT_SAMPLE}
                aria-label="Списък с въпроси"
                className="flex-1 min-h-[260px] w-full rounded-[16px] bg-dark-surface-dim border border-tv-silver/35 px-5 py-4 font-mono text-[14px] leading-[22px] text-on-tv-blue placeholder:text-tv-silver/40 focus:outline-none focus:border-gold resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 shrink-0">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Име на играта"
                  aria-label="Име на играта"
                  className="flex-1 min-w-[220px] max-w-md rounded-full bg-dark-surface-dim border border-tv-silver/35 px-5 py-2.5 text-[14px] text-on-tv-blue placeholder:text-tv-silver/45 focus:outline-none focus:border-gold"
                />

                <button
                  type="button"
                  onClick={handleParseList}
                  className="inline-flex items-center justify-center gap-2.5 px-9 py-3 rounded-full bg-gold text-on-gold font-headline font-bold text-[16px] hover:bg-on-gold-container active:scale-[0.985] transition-all cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(233,195,73,0.28)]"
                >
                  <ListChecks className="w-5 h-5" aria-hidden="true" />
                  <span>Парсирай въпросите</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
              {/* Top review toolbar */}
              <div className="rounded-[18px] bg-dark-surface-container/80 border border-tv-silver/25 px-4 py-3 flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setStep('PASTE')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-tv-silver/35 text-[13px] font-medium text-tv-silver hover:text-gold hover:border-gold/60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Към списъка</span>
                </button>

                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Име на играта"
                  aria-label="Име на играта"
                  className="flex-1 min-w-[200px] rounded-full bg-dark-surface-dim border border-tv-silver/35 px-4 py-1.5 text-[14px] text-on-tv-blue focus:outline-none focus:border-gold"
                />

                <span className="text-[13px] text-tv-silver tabular-nums whitespace-nowrap">
                  {draftQuestions.length} въпроса
                </span>

                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gold/45 text-[12px] font-semibold text-gold hover:bg-gold/15 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Добави</span>
                </button>
              </div>

              {feedback && (
                <div
                  className={`rounded-[12px] px-4 py-2 text-[13px] border shrink-0 ${
                    feedback.type === 'error'
                      ? 'bg-red-950/60 border-red-400/50 text-red-200'
                      : feedback.type === 'warning'
                        ? 'bg-amber-950/50 border-tv-amber/60 text-amber-200'
                        : 'bg-emerald-950/50 border-emerald-400/40 text-emerald-200'
                  }`}
                >
                  <p className="font-semibold">{feedback.text}</p>
                  {feedback.details && (
                    <ul className="list-disc list-inside mt-1 text-[12px] opacity-90">
                      {feedback.details.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* 2-Column Landscape Grid of Editable Question Cards */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 pb-2">
                  {draftQuestions.map((q, idx) => {
                    const tierLabel =
                      idx < 15 ? getTierByLevel(idx + 1).label : 'Бонус';
                    return (
                      <article
                        key={q.id}
                        className="rounded-[16px] bg-dark-surface-container/85 border border-tv-silver/25 p-4 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[12px] tabular-nums">
                            <span className="font-mono font-bold text-gold">
                              #{idx + 1}
                            </span>
                            <span className="text-tv-silver/50" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-tv-silver">
                              {tierLabel}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveQuestion(idx, -1)}
                              aria-label="Премести нагоре"
                              className="w-7 h-7 rounded-full border border-tv-silver/25 text-tv-silver hover:text-gold hover:border-gold disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftQuestions.length - 1}
                              onClick={() => moveQuestion(idx, 1)}
                              aria-label="Премести надолу"
                              className="w-7 h-7 rounded-full border border-tv-silver/25 text-tv-silver hover:text-gold hover:border-gold disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteQuestion(idx)}
                              aria-label="Изтрий въпроса"
                              className="w-7 h-7 rounded-full border border-tv-silver/25 text-tv-silver hover:text-red-300 hover:border-red-400/60 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          value={q.text}
                          onChange={(e) => updateQuestionText(idx, e.target.value)}
                          placeholder="Текст на въпроса..."
                          className="w-full rounded-[10px] bg-dark-surface-dim border border-tv-silver/30 px-3 py-2 text-[14px] font-medium text-on-tv-blue placeholder:text-tv-silver/40 focus:outline-none focus:border-gold resize-none"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {OPTION_KEYS.map((key) => {
                            const isCorrect = q.correct === key;
                            return (
                              <div
                                key={key}
                                className={`flex items-center gap-2 rounded-[10px] border px-2 py-1 transition-colors ${
                                  isCorrect
                                    ? 'bg-emerald-950/45 border-emerald-400/70'
                                    : 'bg-dark-surface-dim/85 border-tv-silver/25'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setCorrectOption(idx, key)}
                                  aria-label={`Маркирай ${key} като верен`}
                                  title={
                                    isCorrect
                                      ? 'Верен отговор'
                                      : 'Маркирай като верен'
                                  }
                                  className={`w-7 h-7 rounded-full font-label font-bold text-[12px] shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
                                    isCorrect
                                      ? 'bg-emerald-500 text-emerald-950'
                                      : 'bg-dark-surface-container-high text-tv-gold-text hover:bg-tv-blue-bright'
                                  }`}
                                >
                                  {isCorrect ? (
                                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  ) : (
                                    key
                                  )}
                                </button>
                                <input
                                  type="text"
                                  value={q.options[key]}
                                  onChange={(e) =>
                                    updateOptionText(idx, key, e.target.value)
                                  }
                                  placeholder={`Отговор ${key}`}
                                  className="flex-1 bg-transparent text-[13px] text-on-tv-blue placeholder:text-tv-silver/40 focus:outline-none min-w-0"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>

              {/* Sticky bottom Create Game action */}
              <div className="pt-2 border-t border-tv-silver/20 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCreateGame}
                  className="inline-flex items-center justify-center gap-2.5 px-10 py-3 rounded-full bg-gold text-on-gold font-headline font-bold text-[16px] hover:bg-on-gold-container active:scale-[0.985] transition-all cursor-pointer whitespace-nowrap shadow-[0_10px_28px_rgba(233,195,73,0.28)]"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{isExistingGame ? 'Запази и играй' : 'Създай игра'}</span>
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
