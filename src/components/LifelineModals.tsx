import { useEffect, useState } from 'react';
import { Pause, Phone, Play, RotateCcw, Users, X } from 'lucide-react';
import type { AnswerKey, AudiencePoll } from '../types/game';
import { ShowLogo } from './ShowLogo';

interface AudienceModalProps {
  poll?: AudiencePoll;
  eliminated?: AnswerKey[];
  onClose: () => void;
}

export function AudienceModal({ onClose }: AudienceModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audience-modal-title"
    >
      <div className="w-full max-w-md rounded-[20px] bg-gradient-to-b from-dark-surface-container to-dark-surface-dim border border-tv-silver/50 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)] animate-subtle-rise text-center">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-tv-silver/20">
          <div className="flex items-center gap-2.5 text-on-tv-blue">
            <Users className="w-5 h-5 text-gold" aria-hidden="true" />
            <h2
              id="audience-modal-title"
              className="font-headline font-bold text-[20px]"
            >
              Помощ от публиката
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори"
            className="w-9 h-9 rounded-full text-tv-silver hover:text-white hover:bg-dark-surface-container-high flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-8 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-tv-blue border-2 border-gold/60 flex items-center justify-center text-gold">
            <Users className="w-8 h-8" aria-hidden="true" />
          </div>
          <p className="text-[16px] leading-[24px] text-on-tv-blue max-w-xs text-balance">
            Гласувайте в залата!
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-full bg-gold text-on-gold font-headline font-bold text-[15px] hover:bg-on-gold-container transition-colors cursor-pointer"
          >
            Обратно към въпроса
          </button>
        </div>
      </div>
    </div>
  );
}

interface PhoneModalProps {
  onClose: () => void;
}

/**
 * Spoiler-free 30-second live studio Phone-a-Friend timer.
 * Does not reveal the correct answer on screen.
 */
export function PhoneModal({ onClose }: PhoneModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, secondsLeft]);

  const progressPct = (secondsLeft / 30) * 100;
  const isUrgent = secondsLeft <= 10;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phone-modal-title"
    >
      <div className="w-full max-w-md rounded-[20px] bg-gradient-to-b from-dark-surface-container to-dark-surface-dim border border-tv-silver/50 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)] animate-subtle-rise text-center">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-tv-silver/20">
          <div className="flex items-center gap-2.5 text-on-tv-blue">
            <Phone className="w-5 h-5 text-gold" aria-hidden="true" />
            <h2
              id="phone-modal-title"
              className="font-headline font-bold text-[20px]"
            >
              Обади се на приятел
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори"
            className="w-9 h-9 rounded-full text-tv-silver hover:text-white hover:bg-dark-surface-container-high flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-7 flex flex-col items-center gap-4">
          <div
            className={`font-mono font-bold text-[64px] leading-none tabular-nums transition-colors ${
              secondsLeft === 0
                ? 'text-red-400'
                : isUrgent
                  ? 'text-tv-amber'
                  : 'text-gold'
            }`}
          >
            {secondsLeft.toString().padStart(2, '0')}
          </div>
          <p className="text-[14px] text-tv-silver">
            {secondsLeft === 0
              ? 'Времето изтече!'
              : running
                ? 'Разговорът тече — 30 секунди за помощ'
                : 'Таймерът е поставен на пауза'}
          </p>

          <div className="w-full h-2.5 rounded-full bg-dark-surface-dim border border-tv-silver/25 overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className={`h-full transition-all duration-300 ${
                isUrgent ? 'bg-tv-amber' : 'bg-gold'
              }`}
            />
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              disabled={secondsLeft === 0}
              onClick={() => setRunning((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-tv-silver/45 text-[13px] font-semibold text-tv-silver hover:text-white hover:border-gold disabled:opacity-40 cursor-pointer"
            >
              {running ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Продължи</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setSecondsLeft(30);
                setRunning(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-tv-silver/45 text-[13px] font-semibold text-tv-silver hover:text-white hover:border-gold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Отначало</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-full bg-gold text-on-gold font-headline font-bold text-[15px] hover:bg-on-gold-container transition-colors cursor-pointer"
        >
          Затвори разговора
        </button>
      </div>
    </div>
  );
}

interface CommercialBreakOverlayProps {
  currentLevel: number;
  onResume: () => void;
}

/**
 * Full-screen spoiler-free pause/commercial break overlay that hides the active question
 * and loops commercial break.wav until resumed.
 */
export function CommercialBreakOverlay({
  currentLevel,
  onResume,
}: CommercialBreakOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 studio-backdrop-start flex flex-col items-center justify-center p-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-overlay-title"
    >
      <div className="flex flex-col items-center gap-6 animate-subtle-rise max-w-lg">
        <ShowLogo variant="stage" />
        <div>
          <h2
            id="break-overlay-title"
            className="font-headline font-bold text-[32px] sm:text-[38px] text-on-tv-blue"
          >
            Рекламна пауза
          </h2>
          <p className="text-[15px] text-tv-silver mt-2 tabular-nums">
            Играта е спряна на въпрос {currentLevel}. Въпросът е скрит.
          </p>
        </div>
        <button
          type="button"
          onClick={onResume}
          className="inline-flex items-center justify-center gap-2.5 px-10 py-4 rounded-full bg-gold text-on-gold font-headline font-bold text-[18px] hover:bg-on-gold-container transition-colors cursor-pointer shadow-[0_12px_36px_rgba(233,195,73,0.28)]"
        >
          <Play className="w-5 h-5 fill-current" aria-hidden="true" />
          <span>Продължи играта</span>
        </button>
      </div>
    </div>
  );
}
