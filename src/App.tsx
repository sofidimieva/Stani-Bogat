import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Home, Volume2, VolumeX } from 'lucide-react';
import { AnswerLozenge, type AnswerVisualState } from './components/AnswerLozenge';
import { GameEditorScreen } from './components/GameEditorScreen';
import { GameOverModal } from './components/GameOverModal';
import { CommercialBreakOverlay, PhoneModal } from './components/LifelineModals';
import { MoneySidebar } from './components/MoneySidebar';
import { RoomLobbyScreen } from './components/RoomLobbyScreen';
import { RotateDeviceOverlay } from './components/RotateDeviceOverlay';
import { ShowLogo } from './components/ShowLogo';
import { StartScreen } from './components/StartScreen';
import {
  formatLeva,
  getGuaranteedPrize,
  getTierByLevel,
} from './data/ladder';
import { getWrongOptions } from './data/questions';
import type {
  AnswerKey,
  AppScreen,
  GamePhase,
  LifelineKey,
  PersistedStats,
  SavedGame,
  TriviaQuestion,
} from './types/game';
import { studioAudio } from './utils/sound';
import {
  createDefaultSavedGame,
  loadSavedGames,
  loadStats,
  saveSavedGames,
  saveStats,
} from './utils/storage';

const INITIAL_LIFELINES: Record<LifelineKey, boolean> = {
  fiftyFifty: false,
  audience: false,
  phone: false,
  pause: false,
};

function tryLockLandscape(): void {
  try {
    const orientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
      | undefined;
    if (orientation?.lock) {
      void orientation.lock('landscape').catch(() => {
        // Browsers reject orientation lock unless fullscreen/installed; CSS overlay handles fallback.
      });
    }
  } catch {
    // Ignore unsupported platforms.
  }
}

export default function App() {
  const [stats, setStats] = useState<PersistedStats>(() => {
    const loaded = loadStats();
    studioAudio.setMuted(loaded.muted);
    return loaded;
  });

  const [savedGames, setSavedGames] = useState<SavedGame[]>(() => loadSavedGames());
  const [selectedGameId, setSelectedGameId] = useState<string>(
    () => loadSavedGames()[0]?.id ?? 'default-classic-15'
  );

  const [screen, setScreen] = useState<AppScreen>('START');

  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [activeDeck, setActiveDeck] = useState<TriviaQuestion[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [selectedAnswer, setSelectedAnswer] = useState<AnswerKey | null>(null);
  const [eliminated, setEliminated] = useState<AnswerKey[]>([]);
  const [lifelinesUsed, setLifelinesUsed] = useState<Record<LifelineKey, boolean>>(
    INITIAL_LIFELINES
  );

  // Active lifeline overlays
  const [phoneModalOpen, setPhoneModalOpen] = useState<boolean>(false);

  const selectedGame: SavedGame =
    savedGames.find((g) => g.id === selectedGameId) ??
    savedGames[0] ??
    createDefaultSavedGame();

  const maxLevels = Math.min(15, Math.max(1, activeDeck.length));
  const currentQuestion: TriviaQuestion | null =
    activeDeck[currentLevel - 1] ?? null;

  // Play intro.wav on start/lobby screens and unlock audio on first user gesture
  useEffect(() => {
    if (screen === 'START' || screen === 'LOBBY') {
      studioAudio.playIntro();
      const unlockOnce = () => {
        studioAudio.unlock();
      };
      window.addEventListener('pointerdown', unlockOnce, { once: true });
      window.addEventListener('keydown', unlockOnce, { once: true });
      return () => {
        window.removeEventListener('pointerdown', unlockOnce);
        window.removeEventListener('keydown', unlockOnce);
      };
    }
    return undefined;
  }, [screen]);

  const updateAndPersistStats = useCallback(
    (updater: (prev: PersistedStats) => PersistedStats) => {
      setStats((prev) => {
        const next = updater(prev);
        saveStats(next);
        return next;
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    updateAndPersistStats((prev) => {
      const nextMuted = !prev.muted;
      studioAudio.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, [updateAndPersistStats]);

  const handleSaveGame = useCallback((gameToSave: SavedGame) => {
    setSavedGames((prev) => {
      const exists = prev.some((g) => g.id === gameToSave.id);
      const next = exists
        ? prev.map((g) => (g.id === gameToSave.id ? gameToSave : g))
        : [gameToSave, ...prev];
      saveSavedGames(next);
      return next;
    });
  }, []);

  const handleDeleteGame = useCallback((gameId: string) => {
    setSavedGames((prev) => {
      const next = prev.filter((g) => g.id !== gameId);
      const safeNext = next.length > 0 ? next : [createDefaultSavedGame()];
      saveSavedGames(safeNext);
      return safeNext;
    });
  }, []);

  const recordOutcome = useCallback(
    (prize: number, won: boolean) => {
      updateAndPersistStats((prev) => ({
        ...prev,
        gamesPlayed: prev.gamesPlayed + 1,
        wins: won ? prev.wins + 1 : prev.wins,
        bestPrize: Math.max(prev.bestPrize, prize),
      }));
    },
    [updateAndPersistStats]
  );

  const startDeck = useCallback((game: SavedGame) => {
    studioAudio.unlock();
    tryLockLandscape();

    // Preserve exact prize-money ordering (no shuffling)
    const deck = game.questions.slice(0, 15).map((q, idx) => ({
      ...q,
      level: idx + 1,
      options: { ...q.options },
    }));

    setActiveDeck(deck);
    setCurrentLevel(1);
    setSelectedAnswer(null);
    setEliminated([]);
    setLifelinesUsed({ ...INITIAL_LIFELINES });
    setPhoneModalOpen(false);
    setPhase('PLAYING');
    setScreen('GAME');

    // Play game starts now.wav entering Q1, then transition to tier BGM (~0.35 vol)
    studioAudio.playGameStartsNow(() => {
      const q1Amount = getTierByLevel(1).amount;
      studioAudio.playTierBgm(q1Amount);
    });
  }, []);

  const handleOpenLobby = useCallback((game?: SavedGame) => {
    studioAudio.unlock();
    tryLockLandscape();
    if (game) {
      setSelectedGameId(game.id);
    }
    setScreen('LOBBY');
  }, []);

  const handleReturnHome = useCallback(() => {
    setPhoneModalOpen(false);
    setPhase('PLAYING');
    setScreen('START');
  }, []);

  const handleReturnLobbyFromGame = useCallback(() => {
    setPhoneModalOpen(false);
    setPhase('PLAYING');
    setScreen('LOBBY');
  }, []);

  // Reveal the currently amber-locked answer (2nd tap)
  const handleRevealLocked = useCallback(() => {
    if (phase !== 'LOCKED' || !currentQuestion || !selectedAnswer) return;

    const isCorrect = selectedAnswer === currentQuestion.correct;
    if (isCorrect) {
      const tier = getTierByLevel(currentLevel);
      setPhase('REVEAL_CORRECT');
      if (currentLevel >= maxLevels) {
        studioAudio.playVictory();
      } else {
        studioAudio.playCorrect(tier.isSafeHaven);
      }
    } else {
      setPhase('REVEAL_WRONG');
      studioAudio.playWrong();
    }
  }, [currentLevel, currentQuestion, maxLevels, phase, selectedAnswer]);

  // Two-Tap Handler: 1st tap = amber lock-in (+ mark.wav, pause BGM); 2nd tap on locked = reveal
  const handleAnswerTap = useCallback(
    (letter: AnswerKey) => {
      if (
        !currentQuestion ||
        eliminated.includes(letter) ||
        phoneModalOpen ||
        phase === 'PAUSED'
      ) {
        return;
      }

      studioAudio.unlock();

      if (phase === 'PLAYING') {
        setSelectedAnswer(letter);
        setPhase('LOCKED');
        studioAudio.playLock();
        return;
      }

      if (phase === 'LOCKED') {
        if (selectedAnswer === letter) {
          handleRevealLocked();
        } else {
          setSelectedAnswer(letter);
          studioAudio.playLock();
        }
      }
    },
    [
      currentQuestion,
      eliminated,
      handleRevealLocked,
      phase,
      phoneModalOpen,
      selectedAnswer,
    ]
  );

  // Advance after correct reveal or finish after wrong/final reveal
  const handleContinueAfterReveal = useCallback(() => {
    studioAudio.stopSfx();
    if (phase === 'REVEAL_CORRECT') {
      if (currentLevel >= maxLevels) {
        const grandPrize = getTierByLevel(maxLevels).amount;
        recordOutcome(grandPrize, true);
        setPhase('VICTORY');
      } else {
        const nextLevel = currentLevel + 1;
        setCurrentLevel(nextLevel);
        setSelectedAnswer(null);
        setEliminated([]);
        setPhase('PLAYING');
        studioAudio.playTierBgm(getTierByLevel(nextLevel).amount);
      }
    } else if (phase === 'REVEAL_WRONG') {
      const guaranteed = getGuaranteedPrize(currentLevel - 1);
      recordOutcome(guaranteed ? guaranteed.amount : 0, false);
      setPhase('GAME_OVER');
    }
  }, [currentLevel, maxLevels, phase, recordOutcome]);

  // Keyboard shortcuts during active play
  useEffect(() => {
    if (screen !== 'GAME' || phoneModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (phase === 'PLAYING' || phase === 'LOCKED') {
        if (key === 'a' || key === '1') handleAnswerTap('A');
        else if (key === 'b' || key === '2') handleAnswerTap('B');
        else if (key === 'c' || key === '3') handleAnswerTap('C');
        else if (key === 'd' || key === '4') handleAnswerTap('D');
        else if (phase === 'LOCKED' && (key === 'enter' || key === ' ')) {
          event.preventDefault();
          handleRevealLocked();
        }
      } else if (
        (phase === 'REVEAL_CORRECT' || phase === 'REVEAL_WRONG') &&
        (key === 'enter' || key === ' ')
      ) {
        event.preventDefault();
        handleContinueAfterReveal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleAnswerTap,
    handleContinueAfterReveal,
    handleRevealLocked,
    phase,
    phoneModalOpen,
    screen,
  ]);

  const handleUseLifeline = useCallback(
    (lifeline: LifelineKey) => {
      if (phase !== 'PLAYING' || !currentQuestion || lifelinesUsed[lifeline]) {
        return;
      }

      studioAudio.unlock();
      setLifelinesUsed((prev) => ({ ...prev, [lifeline]: true }));

      if (lifeline === 'fiftyFifty') {
        studioAudio.playLifelineChime();
        const wrong = getWrongOptions(currentQuestion, eliminated);
        const shuffled = [...wrong].sort(() => Math.random() - 0.5);
        setEliminated(shuffled.slice(0, 2));
      } else if (lifeline === 'audience') {
        studioAudio.playLifelineChime();
      } else if (lifeline === 'phone') {
        studioAudio.playPhoneAFriend();
        setPhoneModalOpen(true);
      } else if (lifeline === 'pause') {
        studioAudio.playCommercialBreak();
        setPhase('PAUSED');
      }
    },
    [currentQuestion, eliminated, lifelinesUsed, phase]
  );

  const handleClosePhoneModal = useCallback(() => {
    studioAudio.stopSfx();
    setPhoneModalOpen(false);
    if (phase === 'PLAYING') {
      studioAudio.playTierBgm(getTierByLevel(currentLevel).amount);
    }
  }, [currentLevel, phase]);

  const handleResumeFromBreak = useCallback(() => {
    setPhase('PLAYING');
    studioAudio.playTierBgm(getTierByLevel(currentLevel).amount);
  }, [currentLevel]);

  const handleWalkAway = useCallback(() => {
    if (phase !== 'PLAYING' || currentLevel <= 1) return;
    const earned = getTierByLevel(currentLevel - 1).amount;
    studioAudio.playWalkAway();
    recordOutcome(earned, false);
    setPhase('WALK_AWAY');
  }, [currentLevel, phase, recordOutcome]);

  const getAnswerState = (letter: AnswerKey): AnswerVisualState => {
    if (eliminated.includes(letter)) return 'eliminated';
    if (phase === 'LOCKED') {
      return selectedAnswer === letter ? 'locked' : 'idle';
    }
    if (phase === 'REVEAL_CORRECT' || phase === 'VICTORY') {
      if (currentQuestion && letter === currentQuestion.correct) return 'correct';
      return 'idle';
    }
    if (phase === 'REVEAL_WRONG' || phase === 'GAME_OVER') {
      if (currentQuestion && letter === currentQuestion.correct) return 'correct';
      if (selectedAnswer === letter) return 'wrong';
      return 'idle';
    }
    return 'idle';
  };

  // --- Screen Routing ---

  if (screen === 'START') {
    return (
      <>
        <StartScreen
          bestPrize={stats.bestPrize}
          muted={stats.muted}
          onToggleMute={handleToggleMute}
          onStart={() => handleOpenLobby()}
          onOpenEditor={() => setScreen('EDITOR')}
        />
        <RotateDeviceOverlay />
      </>
    );
  }

  if (screen === 'EDITOR') {
    return (
      <>
        <GameEditorScreen
          games={savedGames}
          selectedGameId={selectedGame.id}
          onSelectGame={setSelectedGameId}
          onSaveGame={handleSaveGame}
          onDeleteGame={handleDeleteGame}
          onOpenLobby={(game) => handleOpenLobby(game)}
          onBack={handleReturnHome}
        />
        <RotateDeviceOverlay />
      </>
    );
  }

  if (screen === 'LOBBY') {
    return (
      <>
        <RoomLobbyScreen
          game={selectedGame}
          muted={stats.muted}
          onToggleMute={handleToggleMute}
          onStartGame={() => startDeck(selectedGame)}
          onEditGame={() => setScreen('EDITOR')}
          onBack={handleReturnHome}
        />
        <RotateDeviceOverlay />
      </>
    );
  }

  // --- True Landscape Game Board (even on horizontal mobile phones!) ---

  const earnedBeforeCurrent =
    currentLevel > 1 ? getTierByLevel(currentLevel - 1).amount : 0;
  const answerDisabled = phase !== 'PLAYING' && phase !== 'LOCKED';
  const sidebarDisabled = phase !== 'PLAYING';
  const showEndModal =
    phase === 'VICTORY' || phase === 'GAME_OVER' || phase === 'WALK_AWAY';

  return (
    <div className="h-screen overflow-hidden studio-backdrop p-2 sm:p-4 lg:p-5 grid grid-cols-12 gap-2 sm:gap-4 lg:gap-5 items-stretch">
      {/* Main Stage (9 cols): Logo on Top + Question & 2x2 Answer Lozenges */}
      <main className="col-span-9 min-h-0 flex flex-col items-center justify-between gap-2 sm:gap-3 lg:gap-4 relative">
        {/* Minimal top utility row */}
        <div className="w-full flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReturnLobbyFromGame}
            aria-label="Обратно в залата"
            className="inline-flex items-center gap-1.5 px-3 py-1 sm:py-1.5 rounded-full bg-dark-surface-container/60 border border-tv-silver/30 text-[11px] sm:text-[13px] font-medium text-tv-silver hover:text-gold hover:border-gold/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            <span>Зала</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={stats.muted ? 'Включи звука' : 'Изключи звука'}
            title={stats.muted ? 'Включи звука' : 'Изключи звука'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-dark-surface-container/60 border border-tv-silver/30 text-tv-silver hover:text-gold hover:border-gold/60 flex items-center justify-center transition-colors cursor-pointer"
          >
            {stats.muted ? (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            )}
          </button>
        </div>

        {/* Centered Medallion Logo */}
        <div className="flex flex-col items-center justify-center flex-1 min-h-0 gap-2 sm:gap-3">
          <ShowLogo variant="stage" />

          {/* Clean host action button shown ONLY after reveal */}
          {(phase === 'REVEAL_CORRECT' || phase === 'REVEAL_WRONG') && (
            <button
              type="button"
              onClick={handleContinueAfterReveal}
              className="inline-flex items-center gap-1.5 px-5 sm:px-7 py-1.5 sm:py-2 rounded-full bg-gold text-on-gold font-headline font-bold text-[12px] sm:text-[14px] hover:bg-on-gold-container transition-colors cursor-pointer shadow-[0_8px_24px_rgba(233,195,73,0.3)] animate-subtle-rise whitespace-nowrap shrink-0"
            >
              <span>
                {phase === 'REVEAL_WRONG'
                  ? 'Край на играта'
                  : currentLevel >= maxLevels
                    ? 'Край на играта'
                    : 'Следващ въпрос'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Spoiler-free Question + 2x2 Answer Grid */}
        {currentQuestion && phase !== 'PAUSED' && (
          <section
            aria-label="Текущ въпрос"
            className="w-full flex flex-col gap-1.5 sm:gap-2.5 shrink-0"
          >
            {/* Question Lozenge */}
            <div className="w-full flex items-center">
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
              <article className="flex-1 lozenge-hex bg-tv-silver p-0.5">
                <div className="lozenge-hex bg-gradient-to-b from-tv-blue-bright to-tv-blue px-4 sm:px-7 lg:px-10 py-2.5 sm:py-4 lg:py-5 text-center flex items-center justify-center min-h-[54px] sm:min-h-[76px] lg:min-h-[96px]">
                  <h1 className="font-headline font-bold text-[14px] sm:text-[19px] lg:text-[26px] leading-[1.2] lg:leading-[34px] text-on-tv-blue max-w-3xl text-balance">
                    {currentQuestion.text}
                  </h1>
                </div>
              </article>
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
            </div>

            {/* Row 1: Answers A & B */}
            <div className="w-full flex items-center">
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
              <div className="flex-1 grid grid-cols-2 gap-1.5 sm:gap-2 items-center">
                <AnswerLozenge
                  letter="A"
                  text={currentQuestion.options.A}
                  state={getAnswerState('A')}
                  disabled={answerDisabled}
                  onSelect={handleAnswerTap}
                />
                <AnswerLozenge
                  letter="B"
                  text={currentQuestion.options.B}
                  state={getAnswerState('B')}
                  disabled={answerDisabled}
                  onSelect={handleAnswerTap}
                />
              </div>
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
            </div>

            {/* Row 2: Answers C & D */}
            <div className="w-full flex items-center">
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
              <div className="flex-1 grid grid-cols-2 gap-1.5 sm:gap-2 items-center">
                <AnswerLozenge
                  letter="C"
                  text={currentQuestion.options.C}
                  state={getAnswerState('C')}
                  disabled={answerDisabled}
                  onSelect={handleAnswerTap}
                />
                <AnswerLozenge
                  letter="D"
                  text={currentQuestion.options.D}
                  state={getAnswerState('D')}
                  disabled={answerDisabled}
                  onSelect={handleAnswerTap}
                />
              </div>
              <div className="hidden sm:block h-0.5 w-6 lg:w-7 bg-tv-silver/80 shrink-0" />
            </div>
          </section>
        )}
      </main>

      {/* Right Sidebar (3 cols): 4 Oval 1x Lifelines + 15-Level Money Ladder */}
      <MoneySidebar
        currentLevel={currentLevel}
        maxLevels={maxLevels}
        lifelinesUsed={lifelinesUsed}
        disabled={sidebarDisabled}
        canWalkAway={currentLevel > 1}
        currentGuaranteedLabel={formatLeva(earnedBeforeCurrent)}
        onUseLifeline={handleUseLifeline}
        onWalkAway={handleWalkAway}
      />

      {/* Spoiler-Free 30s Phone-a-Friend Timer Modal */}
      {phoneModalOpen && <PhoneModal onClose={handleClosePhoneModal} />}

      {/* Spoiler-Free Commercial Break / Pause Overlay */}
      {phase === 'PAUSED' && (
        <CommercialBreakOverlay
          currentLevel={currentLevel}
          onResume={handleResumeFromBreak}
        />
      )}

      {/* Game Over Modal (shows only Край на Играта) */}
      {showEndModal && (
        <GameOverModal
          onPlayAgain={() => startDeck(selectedGame)}
          onReturnLobby={handleReturnLobbyFromGame}
          onReturnHome={handleReturnHome}
        />
      )}

      <RotateDeviceOverlay />
    </div>
  );
}
