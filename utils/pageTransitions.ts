// Cross-document view transitions (CSS `@view-transition` in index.css): the project picture,
// marked `data-shot="<slug>"` on both pages, morphs between a card and its case study.
// Browsers without the events, or without `window.navigation`, simply navigate.

const SHOT_NAME = 'shot';
// Greek pages sit under `el/`.
const CASE_STUDY_PATH = /^(?:el\/)?projects\/([a-z0-9-]+)\/(index\.html)?$/;

/** The page's path below the base, or an empty string outside it. */
const pagePath = (url: string): string => {
  const base = import.meta.env.BASE_URL;
  const { pathname } = new URL(url, window.location.href);
  return pathname.startsWith(base) ? pathname.slice(base.length) : '';
};

const caseStudySlug = (url: string): string | null =>
  CASE_STUDY_PATH.exec(pagePath(url))?.[1] ?? null;

const isGreek = (url: string): boolean => pagePath(url).startsWith('el/');

/** The picture to carry across, only when exactly one of the two pages is a case study. */
export function sharedShot(fromUrl: string, toUrl: string): string | null {
  // Switching language is not a move between a card and its case study.
  if (!fromUrl || !toUrl || isGreek(fromUrl) !== isGreek(toUrl)) return null;
  const from = caseStudySlug(fromUrl);
  const to = caseStudySlug(toUrl);
  if ((from === null) === (to === null)) return null;
  return from ?? to;
}

const isOnScreen = (element: Element): boolean => {
  const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > header && top < window.innerHeight;
};

const clearName = (element: HTMLElement) => element.style.removeProperty('view-transition-name');

/** Names the picture for this transition. Off screen it stays unnamed, or it would fly in. */
export function nameShot(slug: string, transition: ViewTransition): void {
  // A page restored from the back/forward cache may still carry an old name.
  document.querySelectorAll<HTMLElement>('[data-shot]').forEach(clearName);
  const shot = document.querySelector<HTMLElement>(`[data-shot="${slug}"]`);
  if (!shot || !isOnScreen(shot)) return;
  shot.style.setProperty('view-transition-name', SHOT_NAME);
  const clear = () => clearName(shot);
  // `finished` also settles for a skipped transition.
  transition.finished.then(clear, clear);
}

export function handlePageSwap(event: PageSwapEvent): void {
  const toUrl = event.activation?.entry?.url;
  if (!event.viewTransition || !toUrl) return;
  const slug = sharedShot(window.location.href, toUrl);
  if (slug) nameShot(slug, event.viewTransition);
}

export function handlePageReveal(event: PageRevealEvent): void {
  if (!event.viewTransition) return;
  const fromUrl = window.navigation?.activation?.from?.url ?? document.referrer;
  const slug = sharedShot(fromUrl, window.location.href);
  if (!slug) return;
  // Going back to the home page uses the slower timing.
  if (caseStudySlug(window.location.href) === null) event.viewTransition.types?.add('return');
  nameShot(slug, event.viewTransition);
}

export function setupPageTransitions(): void {
  window.addEventListener('pageswap', handlePageSwap);
  window.addEventListener('pagereveal', handlePageReveal);
}
