export type SoundCueType = 'sah' | 'tidakSah' | 'seri' | 'winner';

let audioCtx: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtxClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxClass) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtxClass();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playBroadcastChime(cue: SoundCueType, isMuted: boolean): void {
  if (isMuted) return;
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  try {
    if (cue === 'sah') {
      playTone(ctx, 587.33, 0, 0.14, 'triangle', 0.08);
      playTone(ctx, 880, 0.07, 0.18, 'triangle', 0.08);
    } else if (cue === 'tidakSah') {
      playTone(ctx, 293.66, 0, 0.16, 'sine', 0.07);
      playTone(ctx, 220, 0.09, 0.2, 'sine', 0.07);
    } else if (cue === 'seri') {
      playTone(ctx, 523.25, 0, 0.14, 'triangle', 0.08);
      playTone(ctx, 659.25, 0.11, 0.14, 'triangle', 0.08);
      playTone(ctx, 523.25, 0.22, 0.22, 'triangle', 0.08);
    } else if (cue === 'winner') {
      playTone(ctx, 523.25, 0, 0.16, 'triangle', 0.09);
      playTone(ctx, 659.25, 0.12, 0.16, 'triangle', 0.09);
      playTone(ctx, 783.99, 0.24, 0.18, 'triangle', 0.09);
      playTone(ctx, 1046.5, 0.38, 0.36, 'triangle', 0.1);
    }
  } catch {
    // Ignore audio errors on restricted autoplay environments
  }
}
