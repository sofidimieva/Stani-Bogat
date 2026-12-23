import type { AnswerKey } from '../types/game';

export type AnswerVisualState =
  | 'idle'
  | 'locked'
  | 'correct'
  | 'wrong'
  | 'eliminated';

interface AnswerLozengeProps {
  letter: AnswerKey;
  text: string;
  state: AnswerVisualState;
  disabled: boolean;
  onSelect: (letter: AnswerKey) => void;
}

export function AnswerLozenge({
  letter,
  text,
  state,
  disabled,
  onSelect,
}: AnswerLozengeProps) {
  const isEliminated = state === 'eliminated';
  const isLocked = state === 'locked';

  let innerSurface =
    'bg-gradient-to-b from-tv-blue-bright to-tv-blue hover:from-[#123ca0] hover:to-tv-blue text-on-tv-blue';
  let letterColor = 'text-tv-gold-text';
  let diamondColor = 'text-on-tv-blue';
  let borderColor = 'bg-tv-silver';
  let extraClass = '';

  if (isLocked) {
    innerSurface = 'bg-tv-amber hover:bg-[#f28b12] text-on-tv-amber';
    letterColor = 'text-on-tv-amber';
    diamondColor = 'text-on-tv-amber';
    borderColor = 'bg-on-gold-container';
  } else if (state === 'correct') {
    innerSurface = 'bg-emerald-600 text-white animate-correct-flash';
    letterColor = 'text-white';
    diamondColor = 'text-white';
    borderColor = 'bg-success';
  } else if (state === 'wrong') {
    innerSurface = 'bg-red-700 text-white';
    letterColor = 'text-white';
    diamondColor = 'text-white';
    borderColor = 'bg-red-300';
  } else if (isEliminated) {
    innerSurface = 'bg-dark-surface-container-low/60 text-transparent';
    letterColor = 'text-transparent';
    diamondColor = 'text-tv-silver/30';
    borderColor = 'bg-tv-silver/35';
    extraClass = 'opacity-45';
  }

  return (
    <button
      type="button"
      disabled={disabled || isEliminated}
      onClick={() => onSelect(letter)}
      aria-label={
        isEliminated
          ? `Отговор ${letter} е премахнат`
          : isLocked
            ? `Отговор ${letter}: ${text}. Натиснете отново за разкриване.`
            : `Отговор ${letter}: ${text}`
      }
      className={`w-full text-left lozenge-hex ${borderColor} p-0.5 transition-transform duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
        disabled || isEliminated
          ? 'cursor-default'
          : 'cursor-pointer active:scale-[0.99]'
      } ${extraClass}`}
    >
      <div
        className={`lozenge-hex ${innerSurface} px-4 sm:px-6 lg:px-8 py-2 sm:py-3 lg:py-3.5 min-h-[38px] sm:min-h-[48px] lg:min-h-[56px] flex items-center gap-2 sm:gap-3 transition-colors duration-150`}
      >
        <span className={`${diamondColor} text-[10px] sm:text-[12px] shrink-0`} aria-hidden="true">
          ◆
        </span>
        <span
          className={`font-label font-bold text-[12px] sm:text-[14px] lg:text-[15px] tracking-[0.04em] shrink-0 ${letterColor}`}
        >
          {letter}:
        </span>
        <span className="font-title font-semibold text-[12px] sm:text-[15px] lg:text-[18px] leading-[1.2] truncate flex-1">
          {isEliminated ? '\u00A0' : text}
        </span>
        {isLocked && (
          <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.04em] text-on-tv-amber/85 shrink-0 whitespace-nowrap">
            Разкрий →
          </span>
        )}
      </div>
    </button>
  );
}
