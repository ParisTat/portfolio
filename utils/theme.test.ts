import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getTheme,
  holdTheme,
  initTheme,
  releaseTheme,
  setTheme,
  THEME_KEY,
  toggleTheme,
  useChosenTheme,
  useTheme,
} from './theme';

const root = () => document.documentElement;
const meta = (name: string) =>
  document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content;

const fromOtherTab = (value: string | null, key: string | null = THEME_KEY) => {
  if (value === null) localStorage.removeItem(THEME_KEY);
  else localStorage.setItem(THEME_KEY, value);
  window.dispatchEvent(new StorageEvent('storage', { key }));
};

const blockStorage = () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
};

beforeEach(() => {
  // Forgets a choice an earlier test could not save.
  setTheme('dark');
  localStorage.clear();
  delete root().dataset.theme;
  document.head.innerHTML =
    '<meta name="color-scheme" content="dark"><meta name="theme-color" content="#07080c">';
});

afterEach(() => {
  releaseTheme();
  vi.restoreAllMocks();
  delete (document as { startViewTransition?: unknown }).startViewTransition;
});

describe('theme', () => {
  it('is dark when nothing is saved', () => {
    initTheme();

    expect(getTheme()).toBe('dark');
    expect(root().dataset.theme).toBe('dark');
  });

  it('applies the saved choice, with colour scheme and browser colour', () => {
    localStorage.setItem(THEME_KEY, 'light');

    initTheme();

    expect(root().dataset.theme).toBe('light');
    expect(meta('color-scheme')).toBe('light');
    expect(meta('theme-color')).toBe('#f7f3ea');
  });

  it.each(['LIGHT', '{"theme":"light"}', 'blue', ''])('falls back to dark on %j', (junk) => {
    localStorage.setItem(THEME_KEY, junk);

    initTheme();

    expect(getTheme()).toBe('dark');
  });

  it('falls back to dark, and still switches, when storage throws', () => {
    blockStorage();

    initTheme();
    expect(getTheme()).toBe('dark');

    setTheme('light');
    expect(getTheme()).toBe('light');
    // A page coming back from the cache must not undo a choice it cannot read.
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(getTheme()).toBe('light');
  });

  it('saves the choice and toggles back', () => {
    initTheme();

    toggleTheme();
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    toggleTheme();
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(meta('theme-color')).toBe('#07080c');
  });

  it('follows a change made in another tab', () => {
    initTheme();

    fromOtherTab('light');
    expect(getTheme()).toBe('light');
    fromOtherTab(null, null); // storage cleared
    expect(getTheme()).toBe('dark');
  });

  it('ignores other keys', () => {
    initTheme();
    setTheme('light');

    fromOtherTab('dark', 'something-else');

    expect(getTheme()).toBe('light');
  });

  it('catches up when restored from the back/forward cache', () => {
    initTheme();
    localStorage.setItem(THEME_KEY, 'light');

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));

    expect(getTheme()).toBe('light');
  });

  it('tells useTheme about every change', () => {
    initTheme();
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe('dark');

    act(() => setTheme('light'));

    expect(result.current).toBe('light');
  });

  it('keeps a choice it could not save, until another tab makes one', () => {
    initTheme();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

    setTheme('light');
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    expect(getTheme()).toBe('light');

    vi.mocked(Storage.prototype.setItem).mockRestore();
    fromOtherTab('dark');
    expect(getTheme()).toBe('dark');
  });

  describe('while the theme is held', () => {
    const chosen = () => renderHook(() => useChosenTheme()).result;

    it('keeps only the last choice, and shows it on release', () => {
      initTheme();
      const result = chosen();
      holdTheme();

      act(() => toggleTheme());
      expect(getTheme()).toBe('dark');
      expect(result.current).toBe('light');
      expect(localStorage.getItem(THEME_KEY)).toBe('light');
      act(() => toggleTheme());
      expect(result.current).toBe('dark');
      act(() => toggleTheme());

      act(() => releaseTheme());
      expect(getTheme()).toBe('light');
      expect(result.current).toBe('light');
    });

    it('changes nothing when the last choice is the theme on screen', () => {
      initTheme();
      holdTheme();
      toggleTheme();
      toggleTheme();
      const listener = vi.spyOn(document.documentElement, 'setAttribute');

      releaseTheme();

      expect(getTheme()).toBe('dark');
      expect(listener).not.toHaveBeenCalled();
    });

    it('holds back a choice made in another tab too', () => {
      initTheme();
      holdTheme();

      fromOtherTab('light');
      expect(getTheme()).toBe('dark');

      releaseTheme();
      expect(getTheme()).toBe('light');
    });
  });

  describe('change from the switch', () => {
    const fakeTransition = () => {
      let finish = () => {};
      const finished = new Promise<void>((resolveFinished) => (finish = resolveFinished));
      const start = vi.fn((update: () => void) => {
        update();
        return { finished };
      });
      Object.assign(document, { startViewTransition: start });
      return { start, finish };
    };

    /** An element with a box, as a switch on screen has. */
    const visibleSwitch = () => {
      const button = document.createElement('button');
      button.getBoundingClientRect = () => ({ left: 0, top: 0, width: 44, height: 44 }) as DOMRect;
      return button;
    };

    it('cross-fades, with no reveal, when the switch is hidden', () => {
      const { start } = fakeTransition();
      initTheme();
      setTheme('dark');
      root().classList.add('theme-switch');

      setTheme('light', document.createElement('button'));

      expect(start).toHaveBeenCalledOnce();
      expect(getTheme()).toBe('light');
      expect(root()).not.toHaveClass('theme-switch');
    });

    it('reveals from the switch inside a view transition', async () => {
      const { start, finish } = fakeTransition();
      initTheme();

      setTheme('light', visibleSwitch());

      expect(start).toHaveBeenCalledOnce();
      expect(getTheme()).toBe('light');
      expect(root()).toHaveClass('theme-switch');
      expect(root().style.getPropertyValue('--switch-at')).toBe('22px 22px');
      finish();
      await vi.waitFor(() => expect(root()).not.toHaveClass('theme-switch'));
    });

    it('keeps the reveal on while a later one is still running', async () => {
      const first = fakeTransition();
      initTheme();
      setTheme('light', visibleSwitch());
      const second = fakeTransition();
      setTheme('dark', visibleSwitch());

      first.finish();
      await new Promise((done) => setTimeout(done));
      expect(root()).toHaveClass('theme-switch');

      second.finish();
      await vi.waitFor(() => expect(root()).not.toHaveClass('theme-switch'));
    });

    it('switches at once under reduced motion', () => {
      const { start } = fakeTransition();
      vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
      initTheme();

      setTheme('light', document.body);

      expect(start).not.toHaveBeenCalled();
      expect(getTheme()).toBe('light');
    });
  });
});

describe('theme-init.js (runs before the first paint)', () => {
  const script = readFileSync(resolve(process.cwd(), 'public/theme-init.js'), 'utf8');
  const run = () => new Function(script)();

  it('applies a saved light theme', () => {
    localStorage.setItem(THEME_KEY, 'light');

    run();

    expect(root().dataset.theme).toBe('light');
  });

  it.each(['dark', 'junk'])('leaves the default for %j', (value) => {
    localStorage.setItem(THEME_KEY, value);

    run();

    expect(root().dataset.theme).toBeUndefined();
  });

  it('survives blocked storage', () => {
    blockStorage();

    expect(run).not.toThrow();
  });
});

/** Every HTML entry in the repo, found on disk so that a new page cannot be missed. */
const SKIPPED = ['node_modules', 'dist', 'coverage', 'public', 'playwright-report', 'test-results'];
const htmlEntries = (folder = ''): string[] =>
  readdirSync(resolve(process.cwd(), folder), { withFileTypes: true }).flatMap((item) => {
    const path = join(folder, item.name);
    if (item.name.startsWith('.') || SKIPPED.includes(item.name)) return [];
    if (item.isDirectory()) return htmlEntries(path);
    return item.name.endsWith('.html') ? [path] : [];
  });

describe('HTML entries', () => {
  it('are found in both languages', () => {
    expect(htmlEntries().length).toBeGreaterThanOrEqual(6);
  });

  it.each(htmlEntries())('%s is ready for either theme', (file) => {
    const head = readFileSync(resolve(process.cwd(), file), 'utf8').split('</head>')[0];

    expect(head).toContain('<script src="/theme-init.js"></script>');
    expect(head).toContain('<meta name="color-scheme" content="dark" />');
    expect(head).toContain('<meta name="theme-color" content="#07080c" />');
  });
});
