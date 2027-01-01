/**
 * Whether the game can be put on the home screen of this phone or tablet, and how. Android browsers can
 * offer a dialog for it (`beforeinstallprompt`); on an iPhone or iPad only the player can do it, in the
 * share sheet.
 */
import { useSyncExternalStore } from 'react';
import { siteElsewhere } from '../../embedded';

export type Phone = 'ios' | 'android';

export interface InstallState {
  /** null on a computer */
  phone: Phone | null;
  /** the page is open inside another app (a chat, for example), which cannot install anything */
  inApp: boolean;
  /** it runs from the home screen, or is known to be there */
  installed: boolean;
  /** the browser can ask by itself */
  canPrompt: boolean;
}

/** Chrome's event, which TypeScript does not know */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const IN_APP = /MicroMessenger|\bQQ\/|Weibo|DingTalk|\bLine\/|FBAN|FBAV|Instagram|BytedanceWebview|musical_ly|; wv\)/i;

export function detectPhone(ua: string, touchPoints: number): Pick<InstallState, 'phone' | 'inApp'> {
  // an iPad says that it is a Mac, but no Mac has a touch screen
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  const phone = ios ? 'ios' : /Android/.test(ua) ? 'android' : null;
  // every real browser on iOS names Safari
  return { phone, inApp: !!phone && (IN_APP.test(ua) || (ios && !/Safari\//.test(ua))) };
}

/** Runs from the home screen, without the bars of a browser */
export function isStandalone(): boolean {
  if ((navigator as { standalone?: boolean }).standalone) return true;
  return ['standalone', 'fullscreen'].some((mode) => matchMedia(`(display-mode: ${mode})`).matches);
}

// what has happened so far: the home page was seen, the player was asked, or the game was installed
type Progress = 'seen' | 'asked' | 'installed';
const KEY = 'ronin-install-v1';

function progress(): Progress | null {
  try {
    return localStorage.getItem(KEY) as Progress | null;
  } catch {
    return null;
  }
}

function setProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, p);
  } catch {
    // private mode
  }
}

let prompt: InstallPromptEvent | null = null;
let state: InstallState = { phone: null, inApp: false, installed: false, canPrompt: false };
const listeners = new Set<() => void>();

function change(patch: Partial<InstallState>) {
  state = { ...state, ...patch };
  for (const l of listeners) l();
}

/** Call before the first render: the browser may offer its dialog at any time. */
export function watchInstall(): void {
  if (siteElsewhere()) return;
  const standalone = isStandalone();
  state = { ...detectPhone(navigator.userAgent, navigator.maxTouchPoints), installed: standalone || progress() === 'installed', canPrompt: false };
  if (!state.phone) return;
  window.addEventListener('beforeinstallprompt', (e) => {
    // the button of the game shows it instead
    e.preventDefault();
    prompt = e as InstallPromptEvent;
    // it is not (or no longer) installed, or the browser would not offer it
    change({ canPrompt: true, installed: false });
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    setProgress('installed');
    change({ canPrompt: false, installed: true });
  });
}

/** Shows the dialog of the browser. */
export async function promptInstall(): Promise<void> {
  const event = prompt;
  if (!event) return;
  // each event works once; the browser sends another one if the player declines
  prompt = null;
  try {
    await event.prompt();
    await event.userChoice;
  } finally {
    change({ canPrompt: !!prompt });
  }
}

/**
 * Whether to suggest the installation without being asked. That happens once, and not to somebody who
 * sees the game for the first time. Call it when the home page opens.
 */
export function timeToAsk(): boolean {
  if (!state.phone || state.inApp || state.installed) return false;
  if (progress() === null) setProgress('seen');
  else return progress() === 'seen';
  return false;
}

export function hasAsked(): void {
  if (progress() !== 'installed') setProgress('asked');
}

export function useInstall(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
