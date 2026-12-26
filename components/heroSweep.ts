// While the hero's ring spreads from the star, the page already has the new theme's colours, so
// whatever the ring has not reached keeps the old ones through `data-look` (index.css). The hero
// text is cut exactly along the ring: a copy in the old colours shows outside it, the real one
// inside. Everything else changes as the ring first touches it.
import type { Theme } from '../utils/theme';
import type { Front } from './black-hole/renderer';

const WHOLE = 'header, .orb, .hero-pause, .hero ~ section';

export interface Sweep {
  /** Shows the page in the colours it is leaving, until the ring arrives. */
  start: (from: Theme) => void;
  follow: (front: Front) => void;
}

/** A copy of the hero text, laid exactly over it, that assistive tech and pointers ignore. */
const copyOf = (wrap: HTMLElement, look: Theme): HTMLElement => {
  const ghost = wrap.cloneNode(true) as HTMLElement;
  ghost.classList.add('hero-ghost');
  ghost.dataset.look = look;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  Object.assign(ghost.style, {
    position: 'absolute',
    left: `${wrap.offsetLeft}px`,
    top: `${wrap.offsetTop}px`,
    width: `${wrap.offsetWidth}px`,
    height: `${wrap.offsetHeight}px`,
    margin: '0',
  });
  return ghost;
};

/** Everything but a circle. The outer rectangle leaves room for focus rings and shadows. */
const outside = (x: number, y: number, r: number, width: number, height: number) =>
  `path(evenodd, "M-50 -50H${width + 50}V${height + 50}H-50Z ` +
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z")`;

export function createSweep(hero: HTMLElement): Sweep {
  let running: { from: Theme; wrap: HTMLElement; ghost: HTMLElement } | null = null;
  let whole: HTMLElement[] = [];

  const end = () => {
    if (!running) return;
    running.ghost.remove();
    running.wrap.style.clipPath = '';
    whole.forEach((element) => element.removeAttribute('data-look'));
    running = null;
  };

  return {
    start: (from) => {
      end();
      const wrap = hero.querySelector<HTMLElement>(':scope > .wrap');
      if (!wrap) return;
      running = { from, wrap, ghost: copyOf(wrap, from) };
      hero.append(running.ghost);
      wrap.style.clipPath = 'circle(0px)';
      whole = [...document.querySelectorAll<HTMLElement>(WHOLE)];
      whole.forEach((element) => (element.dataset.look = from));
    },
    follow: ({ x, y, radius, progress }) => {
      if (!running) return;
      if (progress >= 1) {
        end();
        return;
      }
      const { from, wrap, ghost } = running;
      const to: Theme = from === 'dark' ? 'light' : 'dark';
      // The ring is given from the hero's corner.
      const origin = hero.getBoundingClientRect();
      const box = wrap.getBoundingClientRect();
      const cx = Math.round(x - (box.left - origin.left));
      const cy = Math.round(y - (box.top - origin.top));
      const r = Math.round(radius);
      wrap.style.clipPath = `circle(${r}px at ${cx}px ${cy}px)`;
      ghost.style.clipPath = outside(cx, cy, r, Math.round(box.width), Math.round(box.height));
      for (const element of whole) {
        const rect = element.getBoundingClientRect();
        const dx = Math.max(rect.left - origin.left - x, 0, x - (rect.right - origin.left));
        const dy = Math.max(rect.top - origin.top - y, 0, y - (rect.bottom - origin.top));
        element.dataset.look = Math.hypot(dx, dy) <= radius ? to : from;
      }
    },
  };
}
