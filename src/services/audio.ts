/**
 * Web Audio API sound engine.
 * Generates all sounds programmatically — no external audio files needed.
 */

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let isMuted = false;
let volume = 0.7;

function getContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  rampDown = true,
  delay = 0
): void {
  const ctx = getContext();
  if (!ctx || !masterGain || isMuted) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.value = frequency;
  env.gain.setValueAtTime(0.3, now);
  env.gain.linearRampToValueAtTime(0.3, now + 0.01);

  if (rampDown) {
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
  }

  osc.connect(env);
  env.connect(masterGain);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

// ─── Musical helpers ────────────────────────────────────────────────────────

/** Root note of the combo ladder (C5). */
const COMBO_ROOT_HZ = 523.25;
/** How far each combo step climbs (2 semitones = one whole tone). */
const COMBO_SEMITONES_PER_STEP = 2;
/** Ladder rungs before the pitch stops climbing (keeps it musical). */
const COMBO_LADDER_STEPS = 10;

/** Transposes a frequency by `steps` semitones (equal temperament). */
function semitone(frequency: number, steps: number): number {
  return frequency * Math.pow(2, steps / 12);
}

function playNoise(duration: number, lowpass = 2000): void {
  const ctx = getContext();
  if (!ctx || !masterGain || isMuted) return;

  const now = ctx.currentTime;
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.15, now);
  env.gain.exponentialRampToValueAtTime(0.001, now + duration);

  source.connect(filter);
  filter.connect(env);
  env.connect(masterGain);

  source.start(now);
  source.stop(now + duration);
}

export const SoundService = {
  setVolume(v: number): void {
    volume = Math.max(0, Math.min(1, v));
    if (masterGain) {
      masterGain.gain.value = volume;
    }
  },

  setMuted(muted: boolean): void {
    isMuted = muted;
  },

  getMuted(): boolean {
    return isMuted;
  },

  init(): void {
    getContext();
  },

  playTileSelect(): void {
    playTone(800, 0.06, 'sine');
  },

  playTileMatch(): void {
    playTone(600, 0.1, 'sine', true, 0);
    playTone(900, 0.1, 'sine', true, 0.05);
  },

  playMismatch(): void {
    playTone(420, 0.08, 'sine', true, 0);
    playTone(330, 0.1, 'sine', true, 0.07);
  },

  playInvalid(): void {
    playTone(200, 0.12, 'sawtooth');
  },

  playHint(): void {
    playTone(400, 0.08, 'sine', true, 0);
    playTone(600, 0.08, 'sine', true, 0.08);
    playTone(800, 0.08, 'sine', true, 0.16);
  },

  playShuffle(): void {
    playNoise(0.3, 3000);
  },

  playUndo(): void {
    playNoise(0.15, 2000);
    playTone(500, 0.08, 'sine', true, 0.05);
  },

  /**
   * Combo "ladder": every consecutive match in a chain plays a brighter note
   * than the one before it (Candy Crush style). `level` is the combo count —
   * step 1 sits on the root note and each further step climbs two semitones,
   * so the chain audibly rises and snaps back to the root when the combo
   * resets. Deep chains add a sparkle note on top.
   */
  playCombo(level: number): void {
    const step = Math.max(0, Math.min(level, COMBO_LADDER_STEPS) - 1);
    const root = semitone(COMBO_ROOT_HZ, step * COMBO_SEMITONES_PER_STEP);

    playTone(root, 0.13, 'sine', true, 0);
    // A fifth above lands right after, thickening the higher rungs.
    playTone(semitone(root, 7), 0.12, 'sine', true, 0.055);
    if (level >= 4) {
      playTone(semitone(root, 12), 0.14, 'triangle', true, 0.1);
    }
    if (level >= 7) {
      playTone(semitone(root, 19), 0.16, 'sine', true, 0.15);
    }
  },

  /** Soft metronome tick for the final seconds of a timed round. */
  playCountdownTick(urgent = false): void {
    playTone(urgent ? 1180 : 880, 0.05, 'square', true, 0);
  },

  /** Short bright "ping" used for cascading coin pops on the win screen. */
  playCoinPop(index = 0): void {
    const freq = semitone(1046, Math.min(index, 8) * 2);
    playTone(freq, 0.09, 'triangle', true, 0);
    playTone(semitone(freq, 12), 0.07, 'sine', true, 0.04);
  },

  /** Impact used for the "Board Cleared" stamp landing. */
  playStamp(): void {
    playNoise(0.12, 900);
    playTone(160, 0.18, 'triangle', true, 0);
    playTone(320, 0.14, 'sine', true, 0.02);
  },

  playWin(): void {
    const melody = [523, 659, 784, 1047]; // C5, E5, G5, C6
    melody.forEach((freq, i) => {
      playTone(freq, 0.2, 'sine', true, i * 0.15);
    });
  },

  playButtonTap(): void {
    playTone(1000, 0.03, 'sine');
  },

  playReward(): void {
    playTone(660, 0.08, 'sine', true, 0);
    playTone(880, 0.08, 'sine', true, 0.06);
    playTone(1100, 0.12, 'sine', true, 0.12);
  },

  playLevelUp(): void {
    playTone(523, 0.15, 'sine', true, 0);
    playTone(659, 0.15, 'sine', true, 0.1);
    playTone(784, 0.15, 'sine', true, 0.2);
    playTone(1047, 0.3, 'sine', true, 0.3);
  },
};
