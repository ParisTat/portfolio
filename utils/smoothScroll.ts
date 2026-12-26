// In-page links glide to their section. A script rather than CSS `scroll-behavior`, which gives no
// say over timing and would also animate Tab focus and the browser's own jumps on load, where a
// page transition needs the picture already in place. Arriving on a page stays with scrollToHash.
import { prefersReducedMotion } from './reducedMotion';

const MIN_MS = 700;
const MAX_MS = 1000;
/** Any of these means the visitor has taken over, or history is restoring a position. */
const INTERRUPTS = ['wheel', 'touchstart', 'mousedown', 'keydown', 'popstate'];

let stop = () => {};

export const glideDuration = (distance: number): number => Math.min(MAX_MS, MIN_MS + distance / 16);

/** Gentle ease-in-out. */
const ease = (progress: number) => (1 - Math.cos(Math.PI * progress)) / 2;

/** Where the page should end up, honouring scroll-padding and scroll-margin. */
const destination = (target: HTMLElement): number => {
  const root = document.documentElement;
  const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const top = target.getBoundingClientRect().top + window.scrollY - padding - margin;
  return Math.max(0, Math.min(top, root.scrollHeight - window.innerHeight));
};

const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });

/** As following the anchor would: the next Tab continues from the target. */
const moveFocus = (target: HTMLElement) => {
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
    target.setAttribute('data-glide-target', '');
    const tidy = () => {
      target.removeAttribute('tabindex');
      target.removeAttribute('data-glide-target');
    };
    target.addEventListener('blur', tidy, { once: true });
  }
  target.focus({ preventScroll: true });
};

/** Scrolls to the element and focuses it. A jump under reduced motion. */
export function glideTo(target: HTMLElement): void {
  stop();
  moveFocus(target);
  if (prefersReducedMotion()) {
    jump(destination(target));
    return;
  }
  const from = window.scrollY;
  const duration = glideDuration(Math.abs(destination(target) - from));
  let start: number | undefined;
  let frameId = 0;
  const end = () => {
    cancelAnimationFrame(frameId);
    INTERRUPTS.forEach((type) => window.removeEventListener(type, end, true));
  };
  const step = (now: number) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    // Read on every frame: the layout may shift on the way (a menu closing, content arriving).
    jump(from + (destination(target) - from) * ease(progress));
    if (progress < 1) frameId = requestAnimationFrame(step);
    else end();
  };
  INTERRUPTS.forEach((type) =>
    window.addEventListener(type, end, { capture: true, passive: true }),
  );
  frameId = requestAnimationFrame(step);
  stop = end;
}

/** The element a plain click on a same-page `#link` points at, or null to leave it alone. */
const inPageTarget = (event: MouseEvent) => {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!link || link.hasAttribute('download')) return null;
  if (!['', '_self'].includes(link.getAttribute('target') ?? '')) return null;
  const url = new URL(link.getAttribute('href') ?? '', window.location.href);
  const here = new URL(window.location.href);
  if (url.origin !== here.origin || url.pathname !== here.pathname) return null;
  if (url.search !== here.search || !url.hash) return null;
  const element = document.getElementById(url.hash.slice(1));
  return element ? { element, hash: url.hash } : null;
};

const handleClick = (event: MouseEvent) => {
  const found = inPageTarget(event);
  if (!found || prefersReducedMotion()) return;
  event.preventDefault();
  if (window.location.hash !== found.hash) {
    window.history.pushState(null, '', found.hash);
    // pushState is silent, and the language switch follows the hash.
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  glideTo(found.element);
};

export function setupSmoothScroll(): void {
  // On the document, so the links' own handlers (closing the menu) have already run.
  document.addEventListener('click', handleClick);
}
