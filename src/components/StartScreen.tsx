import { FilePlus2, Play, Volume2, VolumeX } from 'lucide-react';
import { formatLeva } from '../data/ladder';
import { ShowLogo } from './ShowLogo';

interface StartScreenProps {
  bestPrize: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onOpenEditor: () => void;
}

export function StartScreen({
  bestPrize,
  muted,
  onToggleMute,
  onStart,
  onOpenEditor,
}: StartScreenProps) {
  return (
    <div className="h-screen overflow-hidden studio-backdrop-start flex flex-col items-center justify-center p-3 sm:p-6 relative">
      {/* Subtle audio toggle in corner */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Включи звука' : 'Изключи звука'}
        title={muted ? 'Включи звука' : 'Изключи звука'}
        className="absolute top-3 right-3 sm:top-5 sm:right-5 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-dark-surface-container/80 border border-tv-silver/40 text-tv-silver hover:text-gold hover:border-gold/70 flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer"
      >
        {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </button>

      {/* Main Landscape Hero Stage matching Stitch start screen */}
      <main className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center gap-4 sm:gap-7 py-2">
        <div className="flex items-center justify-center animate-subtle-rise">
          <ShowLogo variant="start" />
        </div>

        <div className="flex flex-col items-center justify-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 sm:gap-3 px-9 sm:px-12 py-3 sm:py-5 rounded-full bg-gold text-on-gold font-headline font-bold text-[18px] sm:text-[22px] leading-[1.2] border-2 border-on-gold-container/35 hover:bg-on-gold-container active:scale-[0.985] transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-dark-surface shadow-[0_12px_36px_rgba(233,195,73,0.28)] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-6 h-6 fill-current" aria-hidden="true" />
            <span>Започни игра</span>
          </button>

          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full border border-tv-silver/35 text-[13px] font-semibold text-tv-silver hover:text-gold hover:border-gold/70 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>Игри и импорт</span>
          </button>

          {bestPrize > 0 && (
            <p className="text-[13px] font-medium text-tv-silver/85 tabular-nums">
              Най-добро постижение · {formatLeva(bestPrize)}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
