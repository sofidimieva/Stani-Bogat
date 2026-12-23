import { Home, RotateCcw } from 'lucide-react';

interface GameOverModalProps {
  onPlayAgain: () => void;
  onReturnLobby: () => void;
  onReturnHome: () => void;
}

export function GameOverModal({
  onPlayAgain,
  onReturnLobby,
  onReturnHome,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-modal-title"
    >
      <div className="w-full max-w-md rounded-[24px] bg-gradient-to-b from-dark-surface-container via-dark-surface-container-low to-dark-surface-dim border border-gold/55 p-7 sm:p-8 text-center shadow-[0_28px_90px_rgba(0,0,0,0.85)] animate-subtle-rise flex flex-col items-center gap-6">
        <img
          src="/assets/aistudio/Gemini_Generated_Image_4f54a57c1431536c_57b6f65e.jpeg"
          alt="Лого на Стани богат — 16 А"
          className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-contain bg-[#060C30] border-2 border-gold/60 shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        />

        <h2
          id="gameover-modal-title"
          className="font-headline font-bold text-[28px] sm:text-[34px] leading-tight text-on-tv-blue"
        >
          Край на Играта
        </h2>

        <div className="w-full flex items-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-gold text-on-gold font-headline font-bold text-[15px] hover:bg-on-gold-container transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Нова игра</span>
          </button>

          <button
            type="button"
            onClick={onReturnLobby}
            className="inline-flex items-center justify-center py-3 px-5 rounded-full border border-tv-silver/50 text-tv-silver hover:text-white hover:border-gold transition-colors cursor-pointer whitespace-nowrap font-semibold text-[14px]"
          >
            Зала
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            aria-label="Към началото"
            className="w-11 h-11 rounded-full border border-tv-silver/50 text-tv-silver hover:text-white hover:border-gold flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
