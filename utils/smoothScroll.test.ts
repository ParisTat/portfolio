import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { glideDuration, glideTo, setupSmoothScroll } from './smoothScroll';

let frames: FrameRequestCallback[] = [];
let scrollY = 0;
const scrollTo = vi.fn((options: ScrollToOptions) => {
  scrollY = options.top ?? scrollY;
});

/** Runs the animation frame that is waiting, `at` milliseconds in. */
const frame = (at: number) => {
  const due = frames;
  frames = [];
  due.forEach((callback) => callback(at));
};
const finish = () => {
  frame(0);
  frame(2000);
};

const reducedMotion = (matches: boolean) =>
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches } as MediaQueryList);

const section = (id: string, top: number) => {
  const element = document.body.appendChild(document.createElement('section'));
  element.id = id;
  element.getBoundingClientRect = () => ({ top: top - scrollY }) as DOMRect;
  return element;
};

const link = (href: string, attributes: Record<string, string> = {}) => {
  const anchor = document.body.appendChild(document.createElement('a'));
  anchor.setAttribute('href', href);
  Object.entries(attributes).forEach(([name, value]) => anchor.setAttribute(name, value));
  anchor.innerHTML = '<span>go</span>';
  return anchor;
};

/** True when the script took the click over. */
const click = (anchor: HTMLAnchorElement, init: MouseEventInit = {}) =>
  !anchor
    .querySelector('span')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));

beforeEach(() => {
  frames = [];
  scrollY = 0;
  window.history.replaceState(null, '', '/');
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal('scrollTo', scrollTo);
  Object.defineProperty(window, 'scrollY', { get: () => scrollY, configurable: true });
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(6000);
  document.documentElement.style.scrollPaddingTop = '80px';
  setupSmoothScroll();
});

afterEach(() => {
  window.dispatchEvent(new Event('wheel'));
  document.body.innerHTML = '';
  scrollTo.mockClear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('glideDuration', () => {
  it('lasts 700ms or a little more, never over a second', () => {
    expect(glideDuration(0)).toBe(700);
    expect(glideDuration(1600)).toBe(800);
    expect(glideDuration(50_000)).toBe(1000);
  });
});

describe('in-page links', () => {
  it('glides to the section, below the sticky header, and records the hash', () => {
    section('stack', 3080);

    expect(click(link('#stack'))).toBe(true);
    expect(window.location.hash).toBe('#stack');
    frame(0);
    frame(100);
    expect(scrollY).toBeGreaterThan(0);
    expect(scrollY).toBeLessThan(300);
    frame(2000);

    expect(scrollY).toBe(3000);
    expect(frames).toHaveLength(0);
  });

  it('moves focus to the section, and tidies up when focus leaves', () => {
    const target = section('stack', 3080);

    click(link('#stack'));

    expect(target).toHaveFocus();
    expect(target).toHaveAttribute('tabindex', '-1');
    target.blur();
    expect(target).not.toHaveAttribute('tabindex');
  });

  it('leaves an element that is already focusable as it was', () => {
    const target = section('stack', 3080);
    target.setAttribute('tabindex', '0');

    click(link('#stack'));
    target.blur();

    expect(target).toHaveAttribute('tabindex', '0');
  });

  it('announces the new hash, as following the anchor would', () => {
    section('stack', 3080);
    const heard = vi.fn(() => window.location.hash);
    window.addEventListener('hashchange', heard);

    click(link('#stack'));
    window.removeEventListener('hashchange', heard);

    expect(heard).toHaveReturnedWith('#stack');
  });

  it('does not add a second history entry for the same hash', () => {
    section('stack', 3080);
    window.history.replaceState(null, '', '#stack');
    const push = vi.spyOn(window.history, 'pushState');

    click(link('#stack'));

    expect(push).not.toHaveBeenCalled();
  });

  it('stops at the end of the page', () => {
    section('contact', 5900);

    click(link('#contact'));
    finish();

    expect(scrollY).toBe(6000 - window.innerHeight);
  });

  it('follows a target that moves while gliding', () => {
    const target = section('stack', 3080);
    click(link('#stack'));
    frame(0);

    target.getBoundingClientRect = () => ({ top: 2080 - scrollY }) as DOMRect;
    frame(2000);

    expect(scrollY).toBe(2000);
  });

  it.each(['wheel', 'touchstart', 'mousedown', 'keydown', 'popstate'])(
    'stops at once on %s',
    (type) => {
      section('stack', 3080);
      click(link('#stack'));
      frame(0);
      frame(300);
      const reached = scrollY;

      window.dispatchEvent(new Event(type));
      frame(2000);

      expect(scrollY).toBe(reached);
    },
  );

  it.each([
    ['ctrl', { ctrlKey: true }],
    ['meta', { metaKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('leaves a %s click to the browser', (_name, init) => {
    section('stack', 3080);

    expect(click(link('#stack'), init)).toBe(false);
    expect(frames).toHaveLength(0);
  });

  it.each([
    ['a new tab', '#stack', { target: '_blank' }],
    ['a download', '#stack', { download: 'x' }],
    ['another page', '/other/#stack', {}],
    ['another site', 'https://example.com/#stack', {}],
    ['a missing target', '#nothing', {}],
    ['no hash', '/', {}],
  ])('leaves a link to %s alone', (_name, href, attributes) => {
    section('stack', 3080);
    const anchor = link(href, attributes);
    // jsdom cannot navigate; stop it after the script has had its say.
    let taken = false;
    const after = (event: Event) => {
      taken = event.defaultPrevented;
      event.preventDefault();
    };
    window.addEventListener('click', after);

    click(anchor);
    window.removeEventListener('click', after);

    expect(taken).toBe(false);
    expect(frames).toHaveLength(0);
  });

  it('leaves the jump to the browser under reduced motion', () => {
    reducedMotion(true);
    section('stack', 3080);

    expect(click(link('#stack'))).toBe(false);
    expect(frames).toHaveLength(0);
  });
});

describe('glideTo', () => {
  it('jumps under reduced motion', () => {
    reducedMotion(true);
    scrollY = 3000;
    const target = section('hero', 65);

    glideTo(target);

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
    expect(frames).toHaveLength(0);
    expect(target).toHaveFocus();
  });
});
