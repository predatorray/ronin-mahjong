/**
 * Character voice lines (public/characters/<id>/voice/<line>.m4a, Japanese).
 * Playback is best-effort: a browser that blocks autoplay or lacks the file just stays silent.
 */
import { LineKey, characterById } from '../avatars/characters';

let enabled = true;
let volume = 0.8;
const cache = new Map<string, HTMLAudioElement>();
const played = new Set<number>();

export function configureVoice(opts: { enabled: boolean; volume: number }) {
  enabled = opts.enabled;
  volume = Math.max(0, Math.min(1, opts.volume));
}

export function voiceUrl(avatar: string, line: LineKey) {
  return `${import.meta.env.BASE_URL ?? './'}characters/${characterById(avatar).id}/voice/${line}.m4a`;
}

function audio(avatar: string, line: LineKey): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  const url = voiceUrl(avatar, line);
  let a = cache.get(url);
  if (!a) {
    a = new Audio(url);
    a.preload = 'auto';
    cache.set(url, a);
  }
  return a;
}

/** Warm the cache for the call lines of the characters at the table. */
export function preloadVoices(avatars: string[]) {
  if (!enabled) return;
  for (const id of avatars) for (const l of ['riichi', 'ron', 'tsumo', 'pon', 'chi', 'kan'] as LineKey[]) audio(id, l);
}

/**
 * Speak a line. `key` de-duplicates (e.g. a bubble id) so re-renders never replay it.
 * Resolves with how long the mouth should move (ms), or 0 when nothing plays.
 */
export async function speak(avatar: string, line: LineKey, key?: number): Promise<number> {
  if (key !== undefined) {
    if (played.has(key)) return 0;
    played.add(key);
  }
  if (!enabled || volume === 0) return 0;
  const a = audio(avatar, line);
  if (!a) return 0;
  try {
    a.pause();
    a.currentTime = 0;
    a.volume = volume;
    await a.play();
    const d = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 1;
    return Math.min(3500, d * 1000);
  } catch {
    return 0;
  }
}
