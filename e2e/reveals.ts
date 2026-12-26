import type { Page } from '@playwright/test';

interface Reveal {
  transition: boolean;
  named: boolean;
}

/** Records, on every page shown, whether a view transition ran and carried the picture. */
export const recordReveals = (page: Page) =>
  page.addInitScript(() => {
    window.addEventListener('pagereveal', (event) => {
      // Runs before the page's own listener, so read the name in a later task.
      setTimeout(() => {
        const named = [...document.querySelectorAll<HTMLElement>('[data-shot]')].some(
          (el) => el.style.getPropertyValue('view-transition-name') === 'shot',
        );
        sessionStorage.setItem(
          'reveal',
          JSON.stringify({ transition: Boolean(event.viewTransition), named }),
        );
      }, 0);
    });
  });

export const lastReveal = (page: Page): Promise<Reveal> =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem('reveal') ?? 'null') as Reveal);
