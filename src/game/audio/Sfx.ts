import { settings } from '../settings';
type Name = 'till' | 'water' | 'plant' | 'harvest' | 'coin' | 'hit' | 'level' | 'error' | 'sleep';
const NOTES: Record<Name, [number, number, OscillatorType][]> = {
  till: [[120, 0.08, 'square']], water: [[600, 0.05, 'sine'], [800, 0.06, 'sine']], plant: [[300, 0.06, 'triangle'], [380, 0.06, 'triangle']],
  harvest: [[500, 0.07, 'triangle'], [700, 0.1, 'triangle']], coin: [[880, 0.06, 'square'], [1320, 0.12, 'square']],
  hit: [[90, 0.09, 'sawtooth']], level: [[523, 0.1, 'square'], [659, 0.1, 'square'], [784, 0.18, 'square']],
  error: [[160, 0.15, 'sawtooth']], sleep: [[330, 0.2, 'sine'], [262, 0.3, 'sine']],
};
let ctx: AudioContext | null = null;
export function playSfx(name: Name) {
  if (!settings.sound || settings.volume <= 0) return;
  try {
    ctx = ctx ?? new AudioContext(); if (ctx.state === 'suspended') void ctx.resume();
    let t = ctx.currentTime;
    for (const [f, d, type] of NOTES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.15 * settings.volume, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); t += d * 0.9;
    }
  } catch { /* áudio indisponível */ }
}
