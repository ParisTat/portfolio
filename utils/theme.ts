// Light or dark, as `data-theme` on <html> (colour tokens in index.css). Dark unless the visitor
// chose light. public/theme-init.js applies a saved choice before the first paint: keep its key
// and value in step with this file.
import { useSyncExternalStore } from 'react';
import { prefersReducedMotion } from './reducedMotion';

export type Theme = 'dark' | 'light';

export const THEME_KEY = 'theme';
/** `--color-void` of each theme, for the browser's own chrome. */
const BROWSER_COLOR: Record<Theme, string> = { dark: '#07080c', light: '#f7f3ea' };

const listeners = new Set<() => void>();

export const getTheme = (): Theme =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

/** A choice that storage refused to keep; it holds for as long as this page. */
let unsaved: Theme | null = null;

/** The saved theme, or null when storage is blocked and nothing can be known. */
const readSaved = (): Theme | null => {
  if (unsaved) return unsaved;
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return null;
  }
};

const setMeta = (name: string, content: string) =>
  document.querySelector(`meta[name="${name}"]`)?.setAttribute('content', content);

const apply = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  setMeta('color-scheme', theme);
  setMeta('theme-color', BROWSER_COLOR[theme]);
  notify();
};

const notify = () => listeners.forEach((listener) => listener());

let takesOver: () => boolean = () => false;
let held = false;
/** The choice made while held, waiting for its turn. */
let queued: { theme: Theme; origin?: Element } | null = null;
let reveals = 0;

/** The visitor's last choice, which the page may still be on its way to. */
export const getChosenTheme = (): Theme => queued?.theme ?? getTheme();

/** Changes the page, or queues the change while held. With `origin` the colours spread from it. */
const show = (theme: Theme, origin?: Element) => {
  if (held) {
    queued = { theme, origin };
    notify();
    return;
  }
  const revealHere = origin && !takesOver() && !prefersReducedMotion();
  if (!revealHere || !document.startViewTransition) {
    apply(theme);
    return;
  }
  const root = document.documentElement;
  const { left, top, width, height } = origin.getBoundingClientRect();
  // A switch that is no longer shown (in a closed menu) has no place to reveal from.
  const hidden = !width && !height;
  root.style.setProperty('--switch-at', `${left + width / 2}px ${top + height / 2}px`);
  // Scopes the reveal in index.css away from the transitions between pages. Without it the
  // browser's own cross-fade plays.
  root.classList.toggle('theme-switch', !hidden);
  const reveal = ++reveals;
  // An earlier reveal that was cut short must not take the class from under this one.
  const done = () => {
    if (reveal === reveals) root.classList.remove('theme-switch');
  };
  document.startViewTransition(() => apply(theme)).finished.then(done, done);
};

/** Keeps the page's theme as it is until `releaseTheme`, so a running switch is never cut. */
export function holdTheme(): void {
  held = true;
}

/** Shows the last choice made while held. Safe to call when nothing is held. */
export function releaseTheme(): void {
  held = false;
  const next = queued;
  queued = null;
  if (next && next.theme !== getTheme()) show(next.theme, next.origin);
}

/** Catches up with a choice made in another tab, or before this page came back from the cache. */
const sync = () => show(readSaved() ?? getChosenTheme());

const handleStorage = (event: StorageEvent) => {
  // A null key means the whole storage was cleared.
  if (event.key !== THEME_KEY && event.key !== null) return;
  // Another tab could save, so its choice is newer than one this page could not.
  unsaved = null;
  sync();
};

export function initTheme(): void {
  apply(readSaved() ?? 'dark');
  // Adding the same function again is a no-op, so calling this twice is harmless.
  window.addEventListener('storage', handleStorage);
  window.addEventListener('pageshow', sync);
}

/**
 * Lets the hero show a switch itself: while `takes` answers true there is no page reveal. Returns
 * the release.
 */
export function claimThemeSwitch(takes: () => boolean): () => void {
  takesOver = takes;
  return () => {
    takesOver = () => false;
  };
}

/** Saves and shows a theme. With `origin` the new colours spread out from that element. */
export function setTheme(theme: Theme, origin?: Element): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
    unsaved = null;
  } catch {
    // Blocked or full.
    unsaved = theme;
  }
  show(theme, origin);
}

export const toggleTheme = (origin?: Element): void =>
  setTheme(getChosenTheme() === 'light' ? 'dark' : 'light', origin);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The theme on screen, re-rendering the caller when it changes. */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme);

/** The visitor's choice, for the switch itself. */
export const useChosenTheme = (): Theme => useSyncExternalStore(subscribe, getChosenTheme);
