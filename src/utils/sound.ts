/**
 * Audio engine wired to real .wav files in public/sounds/ (served at ./sounds/).
 *
 * File mapping:
 * - intro.wav              : Start screen & Room Lobby (loop, ~0.35 vol)
 * - game starts now.wav    : Clicking СТАРТ entering Q1 -> transitions to Q1 BGM
 * - bg fast music.wav      : BGM loop for < 1 000 лв. (Q1–Q5, ~0.35 vol)
 * - 1000-5000.wav          : BGM loop for 1 000 – 5 000 лв. (Q6–Q10, ~0.35 vol)
 * - 10000.wav              : BGM loop for 10 000 лв. (Q11, ~0.35 vol)
 * - 20000-30000.wav        : BGM loop for 20 000 – 30 000 лв. (Q12–Q13, ~0.35 vol)
 * - 50000.wav              : BGM loop for 50 000 лв. (Q14, ~0.35 vol)
 * - 100000.wav             : BGM loop for 100 000 лв. (Q15, ~0.35 vol)
 * - mark.wav               : 1st tap amber lock-in (pauses BGM)
 * - right answer.wav       : 2nd tap correct reveal (pauses BGM)
 * - wrong answer.wav       : 2nd tap wrong reveal (pauses BGM)
 * - phoneAFriend.wav       : Phone-a-Friend lifeline (pauses BGM)
 * - commercial break.wav   : Pause / Commercial Break overlay (loop, ~0.35 vol)
 */

export const BGM_VOLUME = 0.35;
const SFX_VOLUME = 0.78;

export function getBgmTrackForPrize(amount: number): string {
  if (amount < 1000) return 'bg fast music.wav';
  if (amount <= 5000) return '1000-5000.wav';
  if (amount === 10000) return '10000.wav';
  if (amount <= 30000) return '20000-30000.wav';
  if (amount === 50000) return '50000.wav';
  return '100000.wav';
}

class StudioAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private missingFiles = new Set<string>();
  private bgmElement: HTMLAudioElement | null = null;
  private currentBgmFile: string | null = null;
  private activeSfxElement: HTMLAudioElement | null = null;
  private transitionToken = 0;

  private buildUrl(fileName: string): string {
    return `./sounds/${encodeURIComponent(fileName)}`;
  }

  public setMuted(value: boolean) {
    this.muted = value;
    if (this.bgmElement) {
      this.bgmElement.muted = value;
      if (value) {
        this.bgmElement.pause();
      } else if (
        this.currentBgmFile &&
        this.unlocked &&
        !this.missingFiles.has(this.currentBgmFile)
      ) {
        void this.bgmElement.play().catch(() => {});
      }
    }
    if (value && this.activeSfxElement) {
      this.activeSfxElement.pause();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Unlocks browser audio on first user gesture and starts pending loop if any. */
  public unlock(): void {
    this.unlocked = true;
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (
      !this.muted &&
      this.bgmElement &&
      this.bgmElement.paused &&
      this.currentBgmFile &&
      !this.missingFiles.has(this.currentBgmFile)
    ) {
      void this.bgmElement.play().catch(() => {});
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainValue = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public stopSfx(): void {
    this.transitionToken += 1;
    if (this.activeSfxElement) {
      this.activeSfxElement.pause();
      this.activeSfxElement.currentTime = 0;
      this.activeSfxElement = null;
    }
  }

  private playSfxFile(
    fileName: string,
    fallback: () => void,
    options: { volume?: number; onEnded?: () => void } = {}
  ): void {
    this.stopSfx();
    const myToken = this.transitionToken;

    if (this.muted) {
      if (options.onEnded) {
        options.onEnded();
      }
      return;
    }

    if (typeof window === 'undefined' || this.missingFiles.has(fileName)) {
      fallback();
      if (options.onEnded) {
        window.setTimeout(() => {
          if (this.transitionToken === myToken) {
            options.onEnded?.();
          }
        }, 550);
      }
      return;
    }

    const audio = new Audio(this.buildUrl(fileName));
    audio.volume = options.volume ?? SFX_VOLUME;
    audio.muted = this.muted;
    this.activeSfxElement = audio;

    let fallbackFired = false;
    const triggerFallback = () => {
      if (fallbackFired) return;
      fallbackFired = true;
      this.missingFiles.add(fileName);
      if (this.activeSfxElement === audio) {
        this.activeSfxElement = null;
      }
      fallback();
      if (options.onEnded) {
        window.setTimeout(() => {
          if (this.transitionToken === myToken) {
            options.onEnded?.();
          }
        }, 550);
      }
    };

    audio.onerror = triggerFallback;
    audio.onended = () => {
      if (this.activeSfxElement === audio) {
        this.activeSfxElement = null;
      }
      if (this.transitionToken === myToken) {
        options.onEnded?.();
      }
    };

    audio.play().catch((err: unknown) => {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotSupportedError') {
        triggerFallback();
      } else {
        fallback();
        if (options.onEnded && this.transitionToken === myToken) {
          window.setTimeout(() => {
            if (this.transitionToken === myToken) {
              options.onEnded?.();
            }
          }, 550);
        }
      }
    });
  }

  public playLoopFile(fileName: string, volume = BGM_VOLUME): void {
    const isSameTrack = this.currentBgmFile === fileName;
    this.currentBgmFile = fileName;

    if (typeof window === 'undefined' || this.missingFiles.has(fileName)) return;

    if (isSameTrack && this.bgmElement) {
      this.bgmElement.volume = volume;
      this.bgmElement.muted = this.muted;
      if (!this.muted && this.bgmElement.paused) {
        void this.bgmElement.play().catch(() => {});
      }
      return;
    }

    if (this.bgmElement) {
      this.bgmElement.pause();
      this.bgmElement.currentTime = 0;
      this.bgmElement = null;
    }

    const audio = new Audio(this.buildUrl(fileName));
    audio.loop = true;
    audio.volume = volume;
    audio.muted = this.muted;
    this.bgmElement = audio;

    audio.onerror = () => {
      this.missingFiles.add(fileName);
      if (this.bgmElement === audio) {
        this.bgmElement = null;
      }
    };

    if (!this.muted) {
      audio.play().catch((err: unknown) => {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotSupportedError') {
          this.missingFiles.add(fileName);
          if (this.bgmElement === audio) {
            this.bgmElement = null;
          }
        }
      });
    }
  }

  public pauseBgm(): void {
    if (this.bgmElement) {
      this.bgmElement.pause();
    }
  }

  public stopAll(): void {
    this.stopSfx();
    if (this.bgmElement) {
      this.bgmElement.pause();
      this.bgmElement.currentTime = 0;
      this.bgmElement = null;
    }
    this.currentBgmFile = null;
  }

  // --- Mapped show cues ---

  public playIntro(): void {
    this.stopSfx();
    this.playLoopFile('intro.wav', BGM_VOLUME);
  }

  public playGameStartsNow(onComplete?: () => void): void {
    if (this.bgmElement) {
      this.bgmElement.pause();
      this.bgmElement.currentTime = 0;
      this.bgmElement = null;
    }
    this.currentBgmFile = null;

    this.playSfxFile(
      'game starts now.wav',
      () => {
        this.playTone(196, 0.6, 'triangle', 0.09, 0);
        this.playTone(293.66, 0.7, 'sine', 0.07, 0.08);
        this.playTone(392, 0.85, 'triangle', 0.06, 0.16);
      },
      { volume: SFX_VOLUME, onEnded: onComplete }
    );
  }

  public playTierBgm(prizeAmount: number): void {
    const file = getBgmTrackForPrize(prizeAmount);
    this.playLoopFile(file, BGM_VOLUME);
  }

  public playLock(): void {
    this.pauseBgm();
    this.playSfxFile('mark.wav', () => {
      this.playTone(146.83, 0.45, 'sawtooth', 0.05, 0, 110);
      this.playTone(220, 0.4, 'triangle', 0.07, 0, 196);
    });
  }

  public playCorrect(isSafeHaven = false): void {
    this.pauseBgm();
    this.playSfxFile('right answer.wav', () => {
      if (isSafeHaven) {
        this.playTone(261.63, 0.45, 'triangle', 0.08, 0);
        this.playTone(329.63, 0.45, 'triangle', 0.08, 0.09);
        this.playTone(392.0, 0.55, 'triangle', 0.08, 0.18);
        this.playTone(523.25, 0.85, 'sine', 0.09, 0.28);
        this.playTone(659.25, 0.95, 'sine', 0.07, 0.36);
      } else {
        this.playTone(329.63, 0.35, 'triangle', 0.07, 0);
        this.playTone(440.0, 0.45, 'triangle', 0.07, 0.08);
        this.playTone(554.37, 0.6, 'sine', 0.06, 0.16);
      }
    });
  }

  public playWrong(): void {
    this.pauseBgm();
    this.playSfxFile('wrong answer.wav', () => {
      this.playTone(185, 0.55, 'sawtooth', 0.055, 0, 165);
      this.playTone(130.81, 0.95, 'triangle', 0.085, 0.22, 98);
    });
  }

  public playPhoneAFriend(): void {
    this.pauseBgm();
    this.playSfxFile('phoneAFriend.wav', () => {
      this.playTone(440, 0.22, 'sine', 0.06, 0, 660);
      this.playTone(660, 0.32, 'triangle', 0.06, 0.14, 880);
    });
  }

  public playCommercialBreak(): void {
    this.stopSfx();
    this.playLoopFile('commercial break.wav', BGM_VOLUME);
  }

  public playLifelineChime(): void {
    this.playTone(440, 0.22, 'sine', 0.06, 0, 660);
    this.playTone(660, 0.32, 'triangle', 0.06, 0.12, 880);
  }

  public playVictory(): void {
    this.pauseBgm();
    this.playSfxFile('right answer.wav', () => {
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(
          n,
          idx === notes.length - 1 ? 1.4 : 0.45,
          'triangle',
          0.07,
          idx * 0.11
        );
      });
    });
  }

  public playWalkAway(): void {
    this.stopAll();
    this.playTone(293.66, 0.45, 'sine', 0.06, 0);
    this.playTone(392.0, 0.65, 'triangle', 0.06, 0.12);
  }
}

export const studioAudio = new StudioAudio();
