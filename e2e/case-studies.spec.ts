import { expect, test, type Page } from '@playwright/test';
import { lastReveal, recordReveals } from './reveals';

const PAGES = [
  { title: 'Ever After', slug: 'ever-after' },
  { title: 'Black Holes', slug: 'black-holes' },
];

const readCaseStudy = (page: Page, title: string) =>
  page.getByRole('link', { name: `Read the case study for ${title}` }).click();

test.describe('Case study pages', () => {
  for (const { title, slug } of PAGES) {
    for (const [where, scroll] of [
      ['from the top', 0],
      ['after scrolling down', 900],
    ] as const) {
      test(`${slug}: returning ${where} lands on the same project card`, async ({ page }) => {
        await recordReveals(page);
        await page.goto('/');
        await readCaseStudy(page, title);
        await expect(page).toHaveURL(new RegExp(`/portfolio/projects/${slug}/$`));
        await expect(page.getByRole('heading', { level: 2, name: 'Problem' })).toBeVisible();
        await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: true });

        await page.evaluate(() => sessionStorage.removeItem('reveal'));
        await page.mouse.wheel(0, scroll);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(scroll);
        // The bar is sticky, so its link is reachable from anywhere on the page.
        await page
          .getByRole('navigation', { name: 'Case study' })
          .getByRole('link', { name: 'All projects' })
          .click();

        await expect(page).toHaveURL(new RegExp(`/portfolio/#project-${slug}$`));
        const card = page.locator(`#project-${slug}`);
        await expect(card).toBeInViewport({ ratio: 0.9 });
        await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: true });
      });
    }

    test(`${slug}: the page ships the CSP and loads without errors or violations`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript(() => {
        const violations: string[] = [];
        (window as unknown as { __csp: string[] }).__csp = violations;
        document.addEventListener('securitypolicyviolation', (event) => {
          violations.push(`${event.violatedDirective} ${event.blockedURI}`);
        });
      });

      await page.goto(`projects/${slug}/`);
      await page.waitForLoadState('networkidle');

      await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveCount(1);
      expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual(
        [],
      );
      expect(errors).toEqual([]);
    });

    test(`${slug}: tabbing backwards never hides the focus under the sticky bars`, async ({
      page,
    }) => {
      // Short, like a zoomed window, so that even the last links can be scrolled under the bars.
      await page.setViewportSize({ width: 1280, height: 320 });
      await page.goto(`projects/${slug}/`);
      const links = page.locator('main a, footer a');
      const hidden: string[] = [];

      for (let index = (await links.count()) - 1; index > 0; index -= 1) {
        // Leave the link we are about to tab back to on screen, but underneath the bars.
        await links.nth(index).evaluate((element) => element.focus({ preventScroll: true }));
        await links.nth(index - 1).evaluate((element) => {
          window.scrollBy({ top: element.getBoundingClientRect().top - 90, behavior: 'instant' });
        });

        await page.keyboard.press('Shift+Tab');

        const covered = await page.evaluate(() => {
          const element = document.activeElement;
          const bar = document.querySelector('.case-bar');
          if (!element || !bar) return 'nothing focused';
          const { top } = element.getBoundingClientRect();
          return top < bar.getBoundingClientRect().bottom ? element.textContent : null;
        });
        if (covered) hidden.push(covered);
      }
      expect(hidden).toEqual([]);
    });

    test(`${slug}: the page has no horizontal scroll at phone width`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`projects/${slug}/`);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
