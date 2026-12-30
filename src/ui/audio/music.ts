/**
 * Background music (public/music): repeats one piece and fades it in and out. Browsers only play sound
 * after the page has been clicked or a key was pressed, so a blocked start is tried again then.
 */
import type { MusicTrack } from '../../session/settings';

const FADE_IN = 1500;
const FADE_OUT = 600;
const CHANGE = 200;

let audio: HTMLAudioElement | null = null;
let track: MusicTrack | null = null;
/** what should be heard now; null is silence */
let wanted: { track: MusicTrack; volume: number } | null = null;
let fading: ReturnType<typeof setInterval> | null = null;

export function playMusic(next: MusicTrack, volume: number): void {
  wanted = { track: next, volume: Math.min(1, Math.max(0, volume)) };
  update();
}

/** Fade out. The same piece goes on from there the next time. */
export function pauseMusic(): void {
  wanted = null;
  update();
}

function update() {
  if (typeof Audio === 'undefined') return;
  if (!wanted || document.hidden) {
    const a = audio;
    if (a && !a.paused) fade(a, 0, FADE_OUT, () => a.pause());
    return;
  }
  if (track !== wanted.track) {
    audio?.pause();
    audio = new Audio(`${import.meta.env.BASE_URL ?? './'}music/${wanted.track}.m4a`);
    audio.loop = true;
    audio.volume = 0;
    track = wanted.track;
  }
  const a = audio!;
  const { volume } = wanted;
  if (!a.paused) return fade(a, volume, CHANGE);
  a.play().then(
    () => fade(a, wanted ? volume : 0, FADE_IN),
    () => {
      for (const type of ['pointerup', 'keydown']) window.addEventListener(type, retry, { once: true, capture: true });
    },
  );
}

function retry() {
  for (const type of ['pointerup', 'keydown']) window.removeEventListener(type, retry, { capture: true });
  update();
}

function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  if (fading) clearInterval(fading);
  const from = a.volume;
  const start = performance.now();
  fading = setInterval(() => {
    const share = Math.min(1, (performance.now() - start) / ms);
    // iOS Safari ignores the volume, but still pauses at the end
    a.volume = from + (to - from) * share;
    if (share < 1) return;
    clearInterval(fading!);
    fading = null;
    done?.();
  }, 40);
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', update);
