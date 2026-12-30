/** What the screens and panels share: the settings, the running game, and the panel that is open. */
import { createContext, useContext } from 'react';
import type { GameSession } from '../session/session';
import type { SavedGame } from '../session/saved';
import type { Settings } from '../session/settings';
import type { ScoreSheet } from '../engine/scoreSheet';
import type { Seat } from '../game/types';
import type { Effect } from './audio/effects';

export type SettingsTab = 'game' | 'sound' | 'language' | 'network' | 'ai';

export type PanelState =
  | { kind: 'characters' | 'join' | 'scan' | 'about' | 'calculator' | 'install' }
  | { kind: 'settings'; tab?: SettingsTab }
  /** before a new game takes the place of one that was left */
  | { kind: 'newGame'; start: () => void }
  // in a room
  | { kind: 'invite' | 'rules' | 'leaveLobby' }
  | { kind: 'seat'; seat: number }
  // at the table
  | { kind: 'menu' | 'endGame' }
  | { kind: 'offline'; seat: Seat };

export interface AppState {
  settings: Settings;
  /** changes some of the settings, at once and for good */
  update(patch: Partial<Settings>): void;
  session: GameSession | null;
  /** the game that can be continued */
  saved: SavedGame | null;
  panel: PanelState | null;
  /** null for none, whatever it was opened from */
  open(panel: PanelState | null): void;
  /** back to where the panel was opened from */
  close(): void;
  playLocal(): void;
  host(): void;
  join(code: string): void;
  resume(): void;
  /** go back to the home page and keep the game */
  pause(): void;
  /** end the game or leave the room for good */
  leave(): void;
  reconnect(): void;
  /** the sheet of the score calculator, which stays when the panel is closed */
  sheet: ScoreSheet;
  setSheet(sheet: ScoreSheet): void;
  play(effect: Effect): void;
  /** let the music be heard outside a game, while its settings are open */
  setMusicPreview(on: boolean): void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const app = useContext(AppContext);
  if (!app) throw new Error('no AppContext');
  return app;
}
