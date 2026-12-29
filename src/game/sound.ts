let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

function playNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  delaySec = 0,
  volume = 0.08,
  type: OscillatorType = 'triangle'
): void {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export function playSwapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playNote(ctx, 360, 0.07, 0, 0.04, 'sine');
}

export function playInvalidSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playNote(ctx, 210, 0.1, 0, 0.06, 'sawtooth');
  playNote(ctx, 165, 0.12, 0.07, 0.05, 'sawtooth');
}

export function playMatchSound(enabled: boolean, combo: number, hasSpecial: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const idx = Math.min(Math.max(0, combo - 1), PENTATONIC_HZ.length - 1);
  const base = PENTATONIC_HZ[idx];
  playNote(ctx, base, 0.18, 0, 0.09, 'triangle');
  playNote(ctx, base * 1.25, 0.2, 0.045, 0.07, 'sine');
  if (hasSpecial) {
    playNote(ctx, base * 1.5, 0.28, 0.09, 0.09, 'triangle');
  }
}

export function playLevelClearSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    playNote(ctx, freq, 0.28, i * 0.08, 0.09, 'triangle');
  });
}

export function playGameOverSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  [392.0, 349.23, 293.66, 261.63].forEach((freq, i) => {
    playNote(ctx, freq, 0.26, i * 0.1, 0.07, 'sine');
  });
}
