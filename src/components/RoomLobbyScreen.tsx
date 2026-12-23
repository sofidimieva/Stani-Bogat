import { ArrowLeft, Play, Settings2, Volume2, VolumeX } from 'lucide-react';
import type { SavedGame } from '../types/game';
import { ShowLogo } from './ShowLogo';

interface RoomLobbyScreenProps {
  game: SavedGame;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onEditGame: () => void;
  onBack: () => void;
}

export function RoomLobbyScreen({
  game,
  muted,
  onToggleMute,
  onStartGame,
  onEditGame,
  onBack,
}: RoomLobbyScreenProps) {
  return (
    <div className="h-screen overflow-hidden studio-backdrop-start flex flex-col justify-between p-3 sm:p-5 relative">
      {/* Minimal top bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-surface-container/70 border border-tv-silver/35 text-[12px] sm:text-[13px] font-medium text-tv-silver hover:text-gold hover:border-gold/60 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Начало</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onEditGame}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-dark-surface-container/70 border border-tv-silver/35 text-[12px] sm:text-[13px] font-medium text-tv-silver hover:text-gold hover:border-gold/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            <span>Редактирай</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Включи звука' : 'Изключи звука'}
            className="w-9 h-9 rounded-full bg-dark-surface-container/70 border border-tv-silver/35 text-tv-silver hover:text-gold hover:border-gold/60 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Center Lobby Stage — Landscape Side-by-Side on short screens */}
      <main className="w-full max-w-4xl mx-auto flex flex-row items-center justify-center gap-6 sm:gap-10 flex-1 min-h-0 py-2">
        <div className="animate-subtle-rise shrink-0">
          <ShowLogo variant="lobby" />
        </div>

        <div className="flex-1 max-w-md rounded-[22px] bg-dark-surface-container/75 border border-tv-silver/35 p-5 sm:p-7 flex flex-col items-center text-center gap-5 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
          <h1 className="font-headline font-bold text-[22px] sm:text-[28px] text-on-tv-blue text-balance leading-tight">
            {game.name}
          </h1>

          <button
            type="button"
            onClick={onStartGame}
            className="w-full inline-flex items-center justify-center gap-3 px-10 py-3 sm:py-3.5 rounded-full bg-gold text-on-gold font-headline font-bold text-[18px] sm:text-[20px] border-2 border-on-gold-container/35 hover:bg-on-gold-container active:scale-[0.985] transition-all cursor-pointer whitespace-nowrap shadow-[0_12px_36px_rgba(233,195,73,0.28)]"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>СТАРТ</span>
          </button>
        </div>
      </main>

      <div className="h-1 shrink-0" aria-hidden="true" />
    </div>
  );
}
