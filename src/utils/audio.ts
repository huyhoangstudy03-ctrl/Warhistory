const BGM_SRC = '/assets/aistudio/Last_Known_Coordinates_e0069518.mp3';
const WAR_BGM_SRC = '/assets/aistudio/Against_the_Barricade_8649a233.mp3';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private warAudio: HTMLAudioElement | null = null;
  private warActive = false;
  private bgmWanted = false;
  private unlockBound = false;
  private muted = false;

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgmAudio) {
      const audio = new Audio(BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.35;
      audio.muted = this.muted;
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  private ensureWarBgm(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.warAudio) {
      const audio = new Audio(WAR_BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.38;
      audio.muted = this.muted;
      this.warAudio = audio;
    }
    return this.warAudio;
  }

  private getActiveTrack(): HTMLAudioElement | null {
    return this.warActive ? this.ensureWarBgm() : this.ensureBgm();
  }

  private bindGestureUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      this.unlockBound = false;
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      window.removeEventListener('click', unlock, true);
      if (this.bgmWanted && !this.muted) {
        const audio = this.getActiveTrack();
        if (audio && audio.paused) {
          audio.play().catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    window.addEventListener('click', unlock, true);
  }

  public startBgm(): void {
    this.bgmWanted = true;
    const audio = this.getActiveTrack();
    if (!audio) return;
    audio.muted = this.muted;
    if (this.muted) return;
    if (audio.paused) {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.bindGestureUnlock();
        });
      }
    }
  }

  public setWarMusicActive(isWar: boolean): void {
    if (this.warActive === isWar) {
      if (this.bgmWanted && !this.muted) {
        const active = this.getActiveTrack();
        const inactive = isWar ? this.bgmAudio : this.warAudio;
        if (inactive && !inactive.paused) {
          inactive.pause();
        }
        if (active && active.paused) {
          const p = active.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              this.bindGestureUnlock();
            });
          }
        }
      }
      return;
    }
    this.warActive = isWar;

    const inactive = isWar ? this.bgmAudio : this.warAudio;
    if (inactive) {
      if (!inactive.paused) {
        inactive.pause();
      }
      if (!isWar) {
        try {
          inactive.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
      }
    }

    if (!this.bgmWanted) return;
    const nextTrack = this.getActiveTrack();
    if (!nextTrack) return;
    nextTrack.muted = this.muted;
    if (isWar) {
      try {
        nextTrack.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata loads
      }
    }
    if (this.muted) return;
    if (nextTrack.paused) {
      const targetState = isWar;
      const p = nextTrack.play();
      if (p && typeof p.then === 'function') {
        p.then(
          () => {
            if (this.warActive !== targetState || this.muted || !this.bgmWanted) {
              nextTrack.pause();
            }
          },
          () => {
            this.bindGestureUnlock();
          },
        );
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
      if (muted && !this.bgmAudio.paused) {
        this.bgmAudio.pause();
      }
    }
    if (this.warAudio) {
      this.warAudio.muted = muted;
      if (muted && !this.warAudio.paused) {
        this.warAudio.pause();
      }
    }
    if (!muted && this.bgmWanted) {
      this.startBgm();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    freqEnd?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(540, 0.06, 'triangle', 0.05, 420);
  }

  public playCountrySelect(): void {
    this.playTone(440, 0.09, 'sine', 0.07, 660);
  }

  public playDiplomacy(): void {
    this.playTone(523.25, 0.14, 'triangle', 0.07);
    window.setTimeout(() => this.playTone(659.25, 0.18, 'triangle', 0.07), 70);
  }

  public playEconomy(): void {
    this.playTone(587.33, 0.09, 'sine', 0.06);
    window.setTimeout(() => this.playTone(880, 0.14, 'sine', 0.06), 60);
  }

  public playAlert(): void {
    this.playTone(392, 0.12, 'triangle', 0.06, 330);
  }

  public playZoom(inward: boolean): void {
    this.playTone(inward ? 480 : 380, 0.05, 'sine', 0.035, inward ? 560 : 310);
  }
}

export const soundEngine = new SoundEngine();
