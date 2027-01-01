/** Starts the service worker (pwa/sw.js), which keeps the game on the device for playing offline. */
import { useEffect, useState } from 'react';
import { siteElsewhere } from '../../embedded';
import { isStandalone } from './install';

/** Best effort: without a service worker the game runs as an ordinary page. */
export function keepOffline(): void {
  // there is none in development, where it would hide changes
  if (!import.meta.env.PROD || siteElsewhere() || !('serviceWorker' in navigator)) return;
  const installed = isStandalone();
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  if (connection?.saveData && !installed) return;
  const start = async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const { active } = await navigator.serviceWorker.ready;
      active?.postMessage('store-music');
      // or else a phone that runs out of space may remove the files
      if (installed) await navigator.storage?.persist?.();
    } catch {
      // private mode, no space left, …
    }
  };
  // the page itself loads first
  if (document.readyState === 'complete') void start();
  else window.addEventListener('load', () => void start(), { once: true });
}

/** true as soon as everything for a game without a network is on the device */
export function useOfflineReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    // it stays pending where no service worker was started
    void navigator.serviceWorker?.ready.then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return ready;
}
