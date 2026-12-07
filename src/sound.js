const MUTE_KEY = 'whack_a_mole_muted';

class SoundEffects {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch {
      // ignore storage errors
    }
  }

  isMuted() {
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', volume = 0.18, slideTo = null, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playWhackNormal() {
    this.playTone(320, 0.08, 'triangle', 0.22, 540);
    this.playTone(580, 0.07, 'sine', 0.14, 720, 0.04);
  }

  playWhackGolden() {
    this.playTone(587, 0.09, 'sine', 0.2, 880);
    this.playTone(880, 0.12, 'triangle', 0.18, 1175, 0.06);
    this.playTone(1175, 0.15, 'sine', 0.14, null, 0.12);
  }

  playBombHit() {
    this.playTone(180, 0.24, 'sawtooth', 0.24, 55);
    this.playTone(120, 0.28, 'square', 0.16, 45, 0.03);
  }

  playComboBonus() {
    this.playTone(660, 0.08, 'sine', 0.14, null, 0.05);
    this.playTone(990, 0.12, 'sine', 0.16, null, 0.11);
  }

  playMiss() {
    this.playTone(190, 0.06, 'sine', 0.08, 140);
  }

  playStart() {
    this.playTone(440, 0.09, 'triangle', 0.16);
    this.playTone(554, 0.09, 'triangle', 0.16, null, 0.09);
    this.playTone(659, 0.16, 'triangle', 0.2, null, 0.18);
  }

  playPassFanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.35 : 0.11, 'triangle', 0.2, null, idx * 0.1);
    });
  }

  playFailTone() {
    this.playTone(392, 0.16, 'triangle', 0.16, 330, 0);
    this.playTone(311, 0.28, 'triangle', 0.16, 240, 0.17);
  }
}

export const soundFX = new SoundEffects();
