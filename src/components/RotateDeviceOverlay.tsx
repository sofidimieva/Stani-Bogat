import { RotateCw } from 'lucide-react';

/**
 * Displayed automatically via CSS media query ONLY on narrow portrait mobile screens
 * (like watching a movie in landscape). Disappears instantaneously once rotated sideways.
 */
export function RotateDeviceOverlay() {
  return (
    <div
      className="rotate-device-overlay fixed inset-0 z-[100] studio-backdrop-start flex-col items-center justify-center p-8 text-center gap-6"
      role="status"
      aria-live="polite"
    >
      <img
        src="/assets/aistudio/Gemini_Generated_Image_4f54a57c1431536c_57b6f65e.jpeg"
        alt="Лого на Стани богат — 16 А"
        className="w-32 h-32 rounded-full object-contain bg-[#060C30] border-2 border-gold/60 shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      />
      <div className="w-14 h-14 rounded-full bg-tv-blue border border-gold/60 flex items-center justify-center text-gold">
        <RotateCw className="w-7 h-7 animate-[spin_3s_linear_infinite]" aria-hidden="true" />
      </div>
      <div className="max-w-xs">
        <h2 className="font-headline font-bold text-[22px] text-on-tv-blue text-balance">
          Завъртете телефона хоризонтално
        </h2>
        <p className="text-[14px] text-tv-silver mt-2">
          Играта е предназначена за хоризонтален екран (като при гледане на филм).
        </p>
      </div>
    </div>
  );
}
