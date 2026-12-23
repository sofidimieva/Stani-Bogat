import { useState } from 'react';

const LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image_4f54a57c1431536c_57b6f65e.jpeg';

interface ShowLogoProps {
  variant: 'start' | 'stage' | 'lobby';
}

export function ShowLogo({ variant }: ShowLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const outerClasses =
    variant === 'start'
      ? 'p-1.5 sm:p-2.5 rounded-full bg-dark-surface-container border-2 border-gold/60 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
      : 'p-1 sm:p-1.5 rounded-full bg-tv-blue border-2 border-tv-silver/80 shadow-[0_18px_60px_rgba(0,0,0,0.55)]';

  const sizeClasses =
    variant === 'start'
      ? 'w-[min(44vh,300px)] h-[min(44vh,300px)] border-2 border-dark-primary/60'
      : variant === 'lobby'
        ? 'w-[min(52vh,260px)] h-[min(52vh,260px)] border border-gold/60'
        : 'w-[min(34vh,280px)] h-[min(34vh,280px)] border border-gold/60';

  return (
    <div className={outerClasses}>
      <div
        className={`${sizeClasses} relative rounded-full overflow-hidden bg-[#060C30] flex items-center justify-center shrink-0`}
      >
        {!imgFailed ? (
          <img
            src={LOGO_SRC}
            alt="Лого на Стани богат — 16 А"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded-full"
          />
        ) : (
          <div className="w-full h-full rounded-full bg-gradient-to-b from-royal-purple via-tv-blue to-dark-surface-dim flex flex-col items-center justify-center p-4 text-center select-none">
            <div className="w-full border-y-2 border-gold/80 py-2 bg-dark-surface-dim/85">
              <span className="font-display font-bold text-lg sm:text-2xl tracking-wider text-gold block">
                СТАНИ
              </span>
              <span className="font-display font-bold text-lg sm:text-2xl tracking-wider text-on-tv-blue block mt-0.5">
                БОГАТ
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
