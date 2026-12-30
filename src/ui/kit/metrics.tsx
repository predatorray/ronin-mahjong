/**
 * The size of the window and what follows from it. Screens are drawn in the units of a phone and scaled
 * by `m`, so that a phone, a tablet and a desktop window show the same picture at a comfortable size.
 */
import { ReactNode, createContext, useContext, useEffect, useState } from 'react';

/** What rounded corners and the camera cut-out of a phone take from each side (px) */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Metrics {
  /** a length in pixels at the scale of this window */
  (length: number): number;
  w: number;
  h: number;
  inset: Insets;
  /** 1 on a typical phone */
  scale: number;
  /** higher than wide, like a phone that is held upright */
  portrait: boolean;
  /** higher than a phone on its side: room for full-height art and larger menus */
  roomy: boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
const NO_INSET: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export function metricsFor(w: number, h: number, inset = NO_INSET): Metrics {
  const portrait = h > w;
  const scale = portrait ? clamp(Math.min(w / 390, h / 720), 0.8, 1.3) : clamp(Math.min(h / 390, w / 844), 0.8, 1.3);
  const m = (length: number) => Math.round(length * scale * 100) / 100;
  return Object.assign(m, { w, h, inset, scale, portrait, roomy: portrait || h > 500 * scale });
}

const MetricsContext = createContext<Metrics>(metricsFor(1280, 800));

/** Only CSS knows the insets, so an element has to be asked. */
function readInsets(): Insets {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  const s = getComputedStyle(probe);
  const inset = { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 };
  probe.remove();
  return inset;
}

export function MetricsProvider({ children }: { children: ReactNode }) {
  const read = () => metricsFor(window.innerWidth, window.innerHeight, readInsets());
  const [value, setValue] = useState(read);
  useEffect(() => {
    // Phones hide the address bar while the page is scrolled down. The game above keeps its size.
    const resized = () => setValue((v: Metrics) => (window.scrollY > 0 && window.innerWidth === v.w ? v : read()));
    const scrolled = () => setValue((v: Metrics) => (window.scrollY > 0 || window.innerHeight === v.h ? v : read()));
    window.addEventListener('resize', resized);
    window.addEventListener('scroll', scrolled, { passive: true });
    return () => {
      window.removeEventListener('resize', resized);
      window.removeEventListener('scroll', scrolled);
    };
  }, []);
  return <MetricsContext.Provider value={value}>{children}</MetricsContext.Provider>;
}

export function useMetrics(): Metrics {
  return useContext(MetricsContext);
}

/** Keeps content away from rounded corners and the camera cut-out of a phone. */
export const safe = {
  top: (px: number) => `max(${px}px, env(safe-area-inset-top))`,
  bottom: (px: number) => `max(${px}px, env(safe-area-inset-bottom))`,
  left: (px: number) => `max(${px}px, env(safe-area-inset-left))`,
  right: (px: number) => `max(${px}px, env(safe-area-inset-right))`,
};
