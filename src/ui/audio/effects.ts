/** Short sounds (public/sounds) and vibration. Best effort: a browser may block or lack either. */

export type Effect = 'tap' | 'discard' | 'draw' | 'call' | 'win' | 'turn';

const VOLUME = 0.6;
/** ms, or on/off pattern */
const BUZZ: Record<Effect, number | number[]> = { tap: 8, draw: 8, turn: 12, discard: 18, call: 18, win: [20, 60, 30] };

let sound = true;
let haptics = true;
const cache = new Map<Effect, HTMLAudioElement>();

export function configureEffects(opts: { sound: boolean; haptics: boolean }) {
  sound = opts.sound;
  haptics = opts.haptics;
}

export function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches;
}

export function playEffect(effect: Effect): void {
  if (sound && typeof Audio !== 'undefined') {
    let a = cache.get(effect);
    if (!a) {
      a = new Audio(`${import.meta.env.BASE_URL ?? './'}sounds/${effect}.wav`);
      a.volume = VOLUME;
      cache.set(effect, a);
    }
    a.currentTime = 0;
    a.play().catch(() => undefined);
  }
  if (haptics && canVibrate()) navigator.vibrate(BUZZ[effect]);
}
