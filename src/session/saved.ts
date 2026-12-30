/**
 * Games that were left and can be continued from the home page.
 *
 * A game on this device is stored as the match at the start of the current hand and the events since
 * then, together with the keys of the seats; replaying them leads back to the same position. An online
 * game goes on in the room: this tab only remembers which one, because its identity and keys are kept in
 * sessionStorage too.
 */
import type { GameEvent, MatchState } from '../game/types';
import type { SeatSecrets } from '../protocol/sra';
import type { SecretStore } from './client';

export type SavedGame = { mode: 'local' } | { mode: 'online'; room: string; host: boolean };

export interface StoredGame {
  v: 1;
  /** the match when the hand began */
  base: MatchState;
  /** what has happened since */
  events: GameEvent[];
  /** the keys of the hand */
  secrets: Record<string, SeatSecrets>;
}

const GAME_KEY = 'ronin-game-v1';
const ROOM_KEY = 'ronin-room-v1';

function storage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return globalThis[kind] ?? null;
  } catch {
    return null;
  }
}

export function loadGame(): StoredGame | null {
  try {
    const game = JSON.parse(storage('localStorage')?.getItem(GAME_KEY) ?? 'null') as StoredGame | null;
    return game?.v === 1 && game.base?.phase === 'playing' && Array.isArray(game.events) ? game : null;
  } catch {
    return null;
  }
}

export function clearGame(): void {
  storage('localStorage')?.removeItem(GAME_KEY);
}

export function rememberRoom(room: string, host: boolean): void {
  storage('sessionStorage')?.setItem(ROOM_KEY, JSON.stringify({ room, host }));
}

export function forgetRoom(): void {
  storage('sessionStorage')?.removeItem(ROOM_KEY);
}

/** The room in which this tab is still playing */
export function savedRoom(): { room: string; host: boolean } | null {
  try {
    const r = JSON.parse(storage('sessionStorage')?.getItem(ROOM_KEY) ?? 'null') as { room?: string; host?: boolean } | null;
    return r?.room ? { room: r.room, host: !!r.host } : null;
  } catch {
    return null;
  }
}

/** The game to continue, if there is one. A room that is still being played goes first. */
export function savedGame(): SavedGame | null {
  const room = savedRoom();
  if (room) return { mode: 'online', ...room };
  return loadGame() ? { mode: 'local' } : null;
}

/** Keeps the stored copy of a running local game up to date. */
export class GameRecorder implements SecretStore {
  private base = '';
  private seq = -1;
  private events: GameEvent[] = [];
  private secrets = new Map<string, SeatSecrets>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dropped = false;

  constructor(from?: StoredGame) {
    if (!from) return;
    this.seq = from.base.handSeq;
    this.base = JSON.stringify(from.base);
    this.secrets = new Map(Object.entries(from.secrets));
  }

  load(key: string): SeatSecrets | null {
    return this.secrets.get(key) ?? null;
  }

  save(key: string, s: SeatSecrets): void {
    this.secrets.set(key, s);
  }

  /** Call after each applied event. */
  record(ev: GameEvent, state: MatchState): void {
    if (state.phase === 'ended') this.drop();
    if (state.phase !== 'playing' || this.dropped) return;
    if (state.handSeq !== this.seq) {
      this.seq = state.handSeq;
      this.base = JSON.stringify(state);
      this.events = [];
      for (const key of this.secrets.keys()) if (Number(key.split(':')[1]) < this.seq) this.secrets.delete(key);
    } else {
      this.events.push(ev);
    }
    this.timer ??= setTimeout(() => this.flush(), 200);
  }

  /** The game is over: it cannot be continued. */
  drop(): void {
    this.dropped = true;
    this.stop();
    clearGame();
  }

  /** Write what has not been written yet. */
  flush(): void {
    if (!this.timer) return;
    this.stop();
    const json = `{"v":1,"base":${this.base},"events":${JSON.stringify(this.events)},"secrets":${JSON.stringify(Object.fromEntries(this.secrets))}}`;
    try {
      storage('localStorage')?.setItem(GAME_KEY, json);
    } catch {
      // no space left: the game goes on, but cannot be continued later
      clearGame();
    }
  }

  private stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}
