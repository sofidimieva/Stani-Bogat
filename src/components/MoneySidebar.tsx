import { Pause, Phone, Users, X } from 'lucide-react';
import { LADDER_DESCENDING } from '../data/ladder';
import type { LifelineKey } from '../types/game';

interface MoneySidebarProps {
  currentLevel: number;
  maxLevels: number;
  lifelinesUsed: Record<LifelineKey, boolean>;
  disabled: boolean;
  canWalkAway: boolean;
  currentGuaranteedLabel: string;
  onUseLifeline: (lifeline: LifelineKey) => void;
  onWalkAway: () => void;
}

export function MoneySidebar({
  currentLevel,
  maxLevels,
  lifelinesUsed,
  disabled,
  canWalkAway,
  currentGuaranteedLabel,
  onUseLifeline,
  onWalkAway,
}: MoneySidebarProps) {
  const lifelineBtnBase =
    'relative h-8 sm:h-10 lg:h-11 rounded-full border sm:border-2 flex items-center justify-center transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold';

  const lifelineClass = (used: boolean) =>
    used
      ? `${lifelineBtnBase} bg-dark-surface-container-low/70 border-tv-silver/35 text-tv-silver/45 cursor-not-allowed`
      : `${lifelineBtnBase} bg-gradient-to-b from-tv-blue-bright to-tv-blue border-tv-silver text-on-tv-blue hover:border-gold hover:from-[#123ca0] cursor-pointer active:scale-[0.97]`;

  return (
    <aside className="col-span-3 min-h-0 rounded-[14px] sm:rounded-[20px] bg-gradient-to-b from-dark-primary-container/60 via-dark-surface-container-low to-dark-surface-dim border border-tv-silver/25 border-l-tv-silver/45 p-2 sm:p-3 lg:p-4 flex flex-col justify-between gap-1.5 sm:gap-2.5 overflow-hidden">
      {/* 4 Oval Metallic-Bordered 1x Lifelines: 50:50, Audience, Phone, Pause/Break */}
      <div className="grid grid-cols-4 gap-1 sm:gap-1.5 items-center shrink-0">
        <button
          type="button"
          disabled={disabled || lifelinesUsed.fiftyFifty}
          onClick={() => onUseLifeline('fiftyFifty')}
          aria-label="Жокер 50 на 50"
          title={lifelinesUsed.fiftyFifty ? 'Използван жокер' : '50:50'}
          className={lifelineClass(lifelinesUsed.fiftyFifty)}
        >
          <span className="font-mono font-bold text-[9px] sm:text-[11px] lg:text-[12px] tabular-nums">
            50:50
          </span>
          {lifelinesUsed.fiftyFifty && (
            <X
              className="absolute w-5 h-5 sm:w-7 sm:h-7 text-red-400/90 stroke-[2.5]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          disabled={disabled || lifelinesUsed.audience}
          onClick={() => onUseLifeline('audience')}
          aria-label="Помощ от публиката"
          title={lifelinesUsed.audience ? 'Използван жокер' : 'Помощ от публиката'}
          className={lifelineClass(lifelinesUsed.audience)}
        >
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          {lifelinesUsed.audience && (
            <X
              className="absolute w-5 h-5 sm:w-7 sm:h-7 text-red-400/90 stroke-[2.5]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          disabled={disabled || lifelinesUsed.phone}
          onClick={() => onUseLifeline('phone')}
          aria-label="Обади се на приятел (30 сек.)"
          title={lifelinesUsed.phone ? 'Използван жокер' : 'Обади се на приятел'}
          className={lifelineClass(lifelinesUsed.phone)}
        >
          <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          {lifelinesUsed.phone && (
            <X
              className="absolute w-5 h-5 sm:w-7 sm:h-7 text-red-400/90 stroke-[2.5]"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          disabled={disabled || lifelinesUsed.pause}
          onClick={() => onUseLifeline('pause')}
          aria-label="Рекламна пауза"
          title={lifelinesUsed.pause ? 'Използвана пауза' : 'Рекламна пауза'}
          className={lifelineClass(lifelinesUsed.pause)}
        >
          <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          {lifelinesUsed.pause && (
            <X
              className="absolute w-5 h-5 sm:w-7 sm:h-7 text-red-400/90 stroke-[2.5]"
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* 15-Level Money Ladder */}
      <ol
        className="flex flex-col justify-between flex-1 min-h-0 py-0.5"
        aria-label="Стълбица на сумите"
      >
        {LADDER_DESCENDING.map((tier) => {
          const isCurrent = tier.level === currentLevel;
          const isPassed = tier.level < currentLevel;
          const isOutOfRange = tier.level > maxLevels;

          let rowClasses =
            'flex items-center justify-between px-2 sm:px-3.5 py-0 sm:py-0.5 leading-none sm:leading-tight transition-colors duration-150 ';
          let diamondClasses = 'text-[8px] sm:text-[10px] ';

          if (isOutOfRange) {
            rowClasses += 'text-tv-silver/25';
            diamondClasses += 'text-tv-silver/20';
          } else if (isCurrent) {
            rowClasses =
              'lozenge-hex-sm bg-tv-amber text-on-tv-amber flex items-center justify-between px-2.5 sm:px-4 py-0.5 sm:py-1 leading-none sm:leading-tight font-bold';
            diamondClasses += 'text-on-tv-amber';
          } else if (tier.isSafeHaven) {
            rowClasses += isPassed ? 'text-on-tv-blue/90' : 'text-on-tv-blue';
            diamondClasses += isPassed ? 'text-gold' : 'text-tv-silver';
          } else if (isPassed) {
            rowClasses += 'text-tv-gold-text/65';
            diamondClasses += 'text-gold/80';
          } else {
            rowClasses += 'text-tv-gold-text';
            diamondClasses += 'text-tv-silver/60';
          }

          return (
            <li
              key={tier.level}
              aria-current={isCurrent ? 'step' : undefined}
              className={rowClasses}
            >
              <span className="font-mono font-bold text-[9px] sm:text-[11px] lg:text-[13px] tabular-nums w-4 sm:w-6">
                {tier.level}
              </span>
              <span className={diamondClasses} aria-hidden="true">
                ◆
              </span>
              <span className="font-mono font-bold text-[9px] sm:text-[11px] lg:text-[13px] tabular-nums text-right flex-1 truncate">
                {tier.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Walk Away button */}
      <div className="pt-1 sm:pt-2 border-t border-tv-silver/20 shrink-0">
        <button
          type="button"
          disabled={disabled || !canWalkAway}
          onClick={onWalkAway}
          className={`w-full py-1 sm:py-2 px-2 sm:px-4 rounded-full text-[9px] sm:text-[11px] lg:text-[12px] font-semibold border transition-colors duration-150 whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
            disabled || !canWalkAway
              ? 'border-tv-silver/20 text-tv-silver/40 cursor-not-allowed'
              : 'border-tv-silver/50 text-tv-silver hover:border-gold hover:text-gold hover:bg-dark-surface-container-high/50 cursor-pointer'
          }`}
        >
          {canWalkAway ? `Вземи ${currentGuaranteedLabel}` : 'Отказ след 1'}
        </button>
      </div>
    </aside>
  );
}
