import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Hero from './Hero';
import { useHeroMotion } from '../utils/heroMotion';
import { createHeroScene, type HeroSceneOptions } from './black-hole/renderer';
import { getTheme, initTheme, setTheme } from '../utils/theme';

vi.mock('./black-hole/renderer', () => ({ createHeroScene: vi.fn() }));

const setRunning = vi.fn();
const destroy = vi.fn();
const setScene = vi.fn();
const warm = vi.fn();
let options: HeroSceneOptions = {};
let motionListener: () => void = () => {};
const query = { matches: false };

beforeEach(() => {
  query.matches = false;
  setRunning.mockClear();
  destroy.mockClear();
  setScene.mockClear();
  warm.mockClear();
  localStorage.clear();
  initTheme();
  vi.mocked(createHeroScene)
    .mockClear()
    .mockImplementation((_elements, given = {}) => {
      options = given;
      return { setRunning, setScene, destroy, warm };
    });
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return query.matches;
    },
    addEventListener: (_type: string, listener: () => void) => (motionListener = listener),
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

describe('Hero', () => {
  it('introduces Paris with a heading, a work link and a CV download', () => {
    render(<Hero />);

    expect(screen.getByRole('heading', { level: 1, name: 'Full-stack engineer' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'See my work' })).toHaveAttribute('href', '#projects');
    expect(screen.getByRole('link', { name: 'Download CV' })).toHaveAttribute(
      'download',
      'Paris_Rafail_Tataridis_CV.pdf',
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('pauses and resumes the animation with its button', async () => {
    const user = userEvent.setup();
    render(<Hero />);
    expect(setRunning).toHaveBeenLastCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Pause motion' }));
    expect(setRunning).toHaveBeenLastCalledWith(false);

    await user.click(screen.getByRole('button', { name: 'Play motion' }));
    expect(setRunning).toHaveBeenLastCalledWith(true);
  });

  it('lets the phone menu pause it, until there is nothing to pause', () => {
    const { result } = renderHook(() => useHeroMotion());
    const { unmount } = render(<Hero />);
    expect(result.current?.running).toBe(true);

    act(() => result.current!.toggle());
    expect(setRunning).toHaveBeenLastCalledWith(false);
    expect(result.current?.running).toBe(false);

    act(() => options.onStill?.(true));
    expect(result.current).toBeNull();
    act(() => options.onStill?.(false));
    unmount();
    expect(result.current).toBeNull();
  });

  it('stays still when the visitor prefers reduced motion', () => {
    query.matches = true;

    render(<Hero />);

    expect(setRunning).not.toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Play motion' })).toBeInTheDocument();
  });

  it('stops when reduced motion is turned on while the page is open', () => {
    render(<Hero />);

    query.matches = true;
    act(() => motionListener());

    expect(setRunning).toHaveBeenLastCalledWith(false);
  });

  it('destroys every black hole it creates, also under StrictMode', () => {
    const { unmount } = render(
      <StrictMode>
        <Hero />
      </StrictMode>,
    );

    unmount();

    expect(destroy).toHaveBeenCalledTimes(vi.mocked(createHeroScene).mock.calls.length);
  });

  describe('preparing the other star', () => {
    const reach = (type: string) => {
      const button = document.body.appendChild(document.createElement('button'));
      button.className = 'theme-toggle';
      button.dispatchEvent(new Event(type, { bubbles: true }));
      button.remove();
    };

    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('does it when idle', () => {
      render(<Hero />);
      expect(warm).not.toHaveBeenCalled();

      vi.advanceTimersByTime(2000);

      expect(warm).toHaveBeenCalledTimes(1);
    });

    it('uses the idle callback where there is one', () => {
      const cancel = vi.fn();
      Object.assign(window, {
        requestIdleCallback: (callback: () => void) => (callback(), 7),
        cancelIdleCallback: cancel,
      });

      render(<Hero />).unmount();

      expect(warm).toHaveBeenCalledTimes(1);
      expect(cancel).toHaveBeenCalledWith(7);
      Object.assign(window, { requestIdleCallback: undefined, cancelIdleCallback: undefined });
    });

    it.each(['pointerover', 'focusin', 'touchstart'])('does it on %s of the switch', (type) => {
      render(<Hero />);

      reach(type);

      expect(warm).toHaveBeenCalledTimes(1);
    });

    it('leaves the idle one out under reduced motion, and everything after unmounting', () => {
      query.matches = true;
      const { unmount } = render(<Hero />);
      vi.advanceTimersByTime(5000);
      expect(warm).not.toHaveBeenCalled();

      unmount();
      reach('pointerover');

      expect(warm).not.toHaveBeenCalled();
    });
  });

  describe('scene', () => {
    /** The hero covers the screen, as at the top of the page, with WebGL running. */
    const onScreen = () => {
      const hero = document.querySelector<HTMLElement>('.hero')!;
      hero.classList.add('gl');
      hero.getBoundingClientRect = () => ({ top: 65, bottom: 800 }) as DOMRect;
    };

    it.each([
      ['dark', 'blackHole'],
      ['light', 'sun'],
    ] as const)('starts in the %s theme with the %s', (theme, scene) => {
      setTheme(theme);

      render(<Hero />);

      expect(options.scene).toBe(scene);
      expect(options.paper).toBe('#f7f3ea');
      expect(setScene).not.toHaveBeenCalled();
    });

    it('lets the ring play when the hero is on screen', () => {
      render(<Hero />);
      onScreen();

      act(() => setTheme('light', document.body));

      expect(setScene).toHaveBeenLastCalledWith('sun', { animate: true });
      expect(document.querySelector('.hero-ghost')).toHaveAttribute('data-look', 'dark');
      act(() => options.onFront?.({ scene: 'sun', progress: 1, x: 0, y: 0, radius: 999 }));
      expect(document.querySelector('.hero-ghost')).toBeNull();
    });

    it('switches without the ring when the hero is scrolled away', () => {
      render(<Hero />);

      act(() => setTheme('light'));

      expect(setScene).toHaveBeenLastCalledWith('sun', { animate: false });
      expect(document.querySelector('.hero-ghost')).toBeNull();
    });

    it('takes the switch from the page reveal only when the hero is on screen', () => {
      const start = vi.fn((update: () => void) => {
        update();
        return { finished: Promise.resolve() };
      });
      Object.assign(document, { startViewTransition: start });
      render(<Hero />);

      act(() => setTheme('light', document.body));
      expect(start).toHaveBeenCalledOnce();

      onScreen();
      act(() => setTheme('dark', document.body));
      expect(start).toHaveBeenCalledOnce();
      delete (document as { startViewTransition?: unknown }).startViewTransition;
    });

    const ringEnds = (scene: 'sun' | 'blackHole') =>
      act(() => options.onFront?.({ scene, progress: 1, x: 0, y: 0, radius: 999 }));

    it('waits for the ring to end, then plays the last choice', () => {
      render(<Hero />);
      onScreen();

      act(() => setTheme('light', document.body));
      act(() => setTheme('dark', document.body));

      expect(getTheme()).toBe('light');
      expect(setScene).toHaveBeenCalledTimes(1);

      ringEnds('sun');
      expect(getTheme()).toBe('dark');
      expect(setScene).toHaveBeenLastCalledWith('blackHole', { animate: true });
      expect(document.querySelectorAll('.hero-ghost')).toHaveLength(1);
      ringEnds('blackHole');
      expect(document.querySelector('.hero-ghost')).toBeNull();
    });

    it('plays nothing more when the last choice is where the ring is heading', () => {
      render(<Hero />);
      onScreen();

      act(() => setTheme('light', document.body));
      act(() => setTheme('dark', document.body));
      act(() => setTheme('light', document.body));
      ringEnds('sun');

      expect(getTheme()).toBe('light');
      expect(setScene).toHaveBeenCalledTimes(1);
    });

    it('lets the theme go when it leaves the page mid-ring', () => {
      const { unmount } = render(<Hero />);
      onScreen();
      act(() => setTheme('light', document.body));
      act(() => setTheme('dark', document.body));

      unmount();

      expect(getTheme()).toBe('dark');
    });

    it('drops the pause button on a device too slow to animate', () => {
      render(<Hero />);

      act(() => options.onStill?.(true));
      expect(screen.queryByRole('button', { name: 'Pause motion' })).not.toBeInTheDocument();

      act(() => options.onStill?.(false));
      expect(screen.getByRole('button', { name: 'Pause motion' })).toBeInTheDocument();
    });
  });
});
