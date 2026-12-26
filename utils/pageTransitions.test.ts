import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  handlePageReveal,
  handlePageSwap,
  nameShot,
  setupPageTransitions,
  sharedShot,
} from './pageTransitions';

const url = (path: string) => `http://localhost:3000${import.meta.env.BASE_URL}${path}`;
const HOME = url('');
const STUDY = url('projects/ever-after/');

const addShot = (top: number) => {
  const shot = document.createElement('div');
  shot.dataset.shot = 'ever-after';
  shot.getBoundingClientRect = () => ({ top, bottom: top + 300 }) as DOMRect;
  document.body.appendChild(shot);
  return shot;
};

const transition = () => {
  let finish: () => void = () => {};
  const finished = new Promise<void>((resolve) => (finish = resolve));
  return { finished, finish, types: new Set<string>() };
};

const name = (element: HTMLElement) => element.style.getPropertyValue('view-transition-name');

const setFrom = (from: string) =>
  vi.stubGlobal('navigation', { activation: { from: { url: from } } });

beforeEach(() => window.history.replaceState(null, '', import.meta.env.BASE_URL));

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('sharedShot', () => {
  it.each([
    ['home to case study', HOME, STUDY, 'ever-after'],
    ['case study to home', STUDY, `${HOME}#project-ever-after`, 'ever-after'],
    ['home to home', HOME, `${HOME}#stack`, null],
    ['case study to case study', STUDY, url('projects/black-holes/'), null],
    ['unknown origin', '', HOME, null],
    ['Greek home to case study', url('el/'), url('el/projects/ever-after/'), 'ever-after'],
    ['Greek case study to home', url('el/projects/ever-after/'), url('el/'), 'ever-after'],
    ['a language switch on a case study', STUDY, url('el/projects/ever-after/'), null],
    ['a language switch on the home page', HOME, url('el/'), null],
    ['pages in different languages', HOME, url('el/projects/ever-after/'), null],
  ])('pairs %s', (_case, from, to, expected) => {
    expect(sharedShot(from, to)).toBe(expected);
  });
});

describe('nameShot', () => {
  it('names an on-screen picture until the transition finishes', async () => {
    const shot = addShot(100);
    const t = transition();

    nameShot('ever-after', t as unknown as ViewTransition);
    expect(name(shot)).toBe('shot');

    t.finish();
    await t.finished;
    await Promise.resolve();
    expect(name(shot)).toBe('');
  });

  it('leaves a picture that is off screen unnamed', () => {
    const shot = addShot(5000);

    nameShot('ever-after', transition() as unknown as ViewTransition);

    expect(name(shot)).toBe('');
  });
});

describe('page events', () => {
  it('names the picture when leaving for a case study', () => {
    const shot = addShot(100);

    handlePageSwap({
      viewTransition: transition(),
      activation: { entry: { url: STUDY } },
    } as unknown as PageSwapEvent);

    expect(name(shot)).toBe('shot');
  });

  it('marks the way back with the return type', () => {
    const shot = addShot(100);
    setFrom(STUDY);
    const viewTransition = transition();

    handlePageReveal({ viewTransition } as unknown as PageRevealEvent);

    expect(name(shot)).toBe('shot');
    expect(viewTransition.types.has('return')).toBe(true);
  });

  it('marks the way back with the return type on the Greek pages too', () => {
    const shot = addShot(100);
    window.history.replaceState(null, '', `${import.meta.env.BASE_URL}el/`);
    setFrom(url('el/projects/ever-after/'));
    const viewTransition = transition();

    handlePageReveal({ viewTransition } as unknown as PageRevealEvent);

    expect(name(shot)).toBe('shot');
    expect(viewTransition.types.has('return')).toBe(true);
  });

  it('falls back to the referrer without window.navigation', () => {
    const shot = addShot(100);
    vi.stubGlobal('navigation', undefined);
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(STUDY);

    handlePageReveal({ viewTransition: transition() } as unknown as PageRevealEvent);

    expect(name(shot)).toBe('shot');
  });

  it('does nothing when the browser runs no transition', () => {
    const shot = addShot(100);
    setFrom(STUDY);

    handlePageReveal({ viewTransition: null } as unknown as PageRevealEvent);
    handlePageSwap({ viewTransition: null } as unknown as PageSwapEvent);

    expect(name(shot)).toBe('');
  });

  it('listens for both page events', () => {
    const add = vi.spyOn(window, 'addEventListener');

    setupPageTransitions();

    expect(add.mock.calls.map(([type]) => type)).toEqual(['pageswap', 'pagereveal']);
  });
});
