import { expect, test, type Page } from '@playwright/test';
import { lastReveal, recordReveals } from './reveals';

const PAGES = ['', 'projects/ever-after/', 'projects/black-holes/'];

const switchTo = (page: Page, name: 'English' | 'Ελληνικά') =>
  page.locator('header').getByRole('link', { name, exact: true });

const forget = (page: Page) => page.evaluate(() => sessionStorage.removeItem('reveal'));

test.describe('Language switch', () => {
  for (const width of [390, 1280]) {
    test(`switches the home page both ways and keeps the section at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      // No page transition: while one runs a click cannot land, and Playwright's retries scroll.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('#stack');

      await expect(switchTo(page, 'English')).toHaveAttribute('aria-current', 'page');
      await switchTo(page, 'Ελληνικά').click();
      await expect(page).toHaveURL(/\/portfolio\/el\/#stack$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'el');
      await expect(page.locator('#stack h2')).toHaveText('Τι χρησιμοποιώ και πού');
      await expect(page.locator('#stack')).toBeInViewport();

      await switchTo(page, 'English').click();
      await expect(page).toHaveURL(/\/portfolio\/#stack$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });

    test(`switches a case study without moving the picture at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await recordReveals(page);
      await page.goto('projects/ever-after/');
      await forget(page);

      await switchTo(page, 'Ελληνικά').click();

      await expect(page).toHaveURL(/\/portfolio\/el\/projects\/ever-after\/$/);
      await expect(page.getByRole('heading', { level: 2, name: 'Το πρόβλημα' })).toBeVisible();
      await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: false });

      await switchTo(page, 'English').click();
      await expect(page).toHaveURL(/\/portfolio\/projects\/ever-after\/$/);
    });
  }

  for (const { path, anchor } of [
    { path: '', anchor: 'experience' },
    { path: 'projects/ever-after/', anchor: 'cs-result' },
  ]) {
    test(`${path || 'home'}: switching keeps the place reached by scrolling`, async ({ page }) => {
      await page.goto(path || './');
      await page
        .locator(`#${anchor}`)
        .evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));

      await switchTo(page, 'Ελληνικά').click();

      await expect(page).toHaveURL(new RegExp(`/portfolio/el/${path}#${anchor}$`));
      await expect(page.locator(`#${anchor}`)).toBeInViewport();
    });
  }

  for (const path of ['', 'projects/ever-after/']) {
    test(`${path || 'home'}: focusing a sticky bar does not move the page`, async ({ page }) => {
      await page.goto(path || './');
      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));

      // By keyboard the bars are reached the same way, and they are already in view.
      for (const control of await page
        .locator('header :is(a, button):visible, .case-bar a')
        .all()) {
        await control.evaluate((element) => element.focus());
        expect(await page.evaluate(() => window.scrollY)).toBe(1500);
      }
    });
  }

  test('switching from the hero goes to the top, whatever the hash', async ({ page }) => {
    await page.goto('#stack');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));

    await switchTo(page, 'Ελληνικά').click();

    await expect(page).toHaveURL(/\/portfolio\/el\/$/);
  });

  for (const slug of ['ever-after', 'black-holes']) {
    test(`${slug}: the Greek pages carry the picture both ways`, async ({ page }) => {
      await recordReveals(page);
      await page.goto('el/');
      await page.locator(`#project-${slug} a.btn-main`).click();
      await expect(page).toHaveURL(new RegExp(`/portfolio/el/projects/${slug}/$`));
      await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: true });

      await forget(page);
      await page.locator('.case-bar a').click();

      await expect(page).toHaveURL(new RegExp(`/portfolio/el/#project-${slug}$`));
      await expect(page.locator(`#project-${slug}`)).toBeInViewport({ ratio: 0.9 });
      await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: true });
    });
  }

  for (const width of [320, 1440]) {
    test(`every Greek diagram label stays inside its box at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('el/projects/ever-after/');
      await page.evaluate(() => document.fonts.ready);

      const spilling = await page.evaluate(() =>
        [...document.querySelectorAll<SVGTextElement>('main .shot svg text')]
          .filter((text) => text.getBoundingClientRect().width > 0)
          .filter((text) => {
            const box = text.parentElement!.querySelector('rect')!.getBoundingClientRect();
            const { left, right } = text.getBoundingClientRect();
            // Keep at least a little air before the edge.
            return right > box.right - (left - box.left) / 2;
          })
          .map((text) => text.textContent),
      );
      expect(spilling).toEqual([]);
    });
  }

  for (const path of PAGES) {
    test(`/el/${path}: fits 320px, with a one-row header and a full-size switch`, async ({
      page,
    }) => {
      for (const width of [320, 640, 768, 1024]) {
        await page.setViewportSize({ width, height: 700 });
        await page.goto(`el/${path}`);
        await page.evaluate(() => document.fonts.ready);

        // body clips sideways overflow, so look at the elements and not only the scroll width.
        const outside = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>('h1,h2,h3,p,a,button,li,dt,dd,input,.row>*')]
            .filter((el) => !el.closest('.sr-only') && !el.matches('.sr-only'))
            .filter((el) => {
              const box = el.getBoundingClientRect();
              const clipped = el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0;
              return box.width > 0 && (box.right > window.innerWidth + 0.5 || clipped);
            })
            .map((el) => el.textContent),
        );
        expect(outside, `${width}px`).toEqual([]);
        expect((await page.locator('header').boundingBox())?.height, `${width}px`).toBe(65);
        for (const name of ['English', 'Ελληνικά'] as const) {
          await expect(switchTo(page, name)).toBeVisible();
          expect((await switchTo(page, name).boundingBox())?.height).toBeGreaterThanOrEqual(44);
        }
      }
    });

    test(`/el/${path}: loads the Greek font, the English page does not`, async ({ page }) => {
      const errors: string[] = [];
      const fonts: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('request', (request) => {
        if (request.resourceType() === 'font') fonts.push(request.url());
      });

      await page.goto(path || './');
      await page.waitForLoadState('networkidle');
      expect(fonts.filter((url) => url.includes('commissioner'))).toEqual([]);

      await page.goto(`el/${path}`);
      await page.waitForLoadState('networkidle');
      expect(fonts.filter((url) => url.includes('commissioner'))).toHaveLength(1);
      expect(fonts.find((url) => url.includes('commissioner'))).toContain('greek');
      expect(errors).toEqual([]);
    });
  }
});
