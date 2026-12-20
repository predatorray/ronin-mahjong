import { useEffect, useReducer, useState } from 'react';
import type { GameSession } from '../session/session';
import { loadSettings, saveSettings, Settings } from '../session/settings';

/** Re-render whenever the session (state, prompts, bubbles) changes. */
export function useSession(session: GameSession | null): number {
  const [n, bump] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (!session) return;
    return session.subscribe(bump);
  }, [session]);
  return n;
}

export function useHashRoute(): string[] {
  const parse = () => window.location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function useSettings(): [Settings, (s: Settings) => void] {
  const [s, set] = useState(loadSettings);
  return [
    s,
    (next) => {
      saveSettings(next);
      set(next);
    },
  ];
}

/** Ticks every `ms` while `active` (for countdowns). */
export function useNow(active: boolean, ms = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [active, ms]);
  return now;
}

/** Query parameters from the hash (e.g. #/local?test=1) */
export function hashParams(): URLSearchParams {
  const q = window.location.hash.split('?')[1] ?? '';
  return new URLSearchParams(q);
}
