import { expect, test, type Page } from '@playwright/test';

const LANGUAGES = [
  { prefix: '', open: 'Open menu', close: 'Close menu' },
  { prefix: 'el/', open: 'Άνοιγμα μενού', close: 'Κλείσιμο μενού' },
];
const PAGES = ['', 'projects/ever-after/'];

const toggle = (page: Page) => page.locator('header button[aria-controls="site-nav"]');
const menu = (page: Page) => page.locator('#site-nav');

/** Where the bar's button and the page under it are. Neither may move when the menu opens. */
const positions = (page: Page) =>
  page.evaluate(() =>
    ['header button[aria-controls]', 'header a', 'main', 'main h1'].map((selector) => {
      const { x, y } = document.querySelector(selector)!.getBoundingClientRect();
      return `${selector} ${Math.round(x)},${Math.round(y)}`;
    }),
  );

/** True when the element is what a tap in its middle would hit. */
const onTop = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    });

test.describe('Phone menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const { prefix, open, close } of LANGUAGES) {
    for (const path of PAGES) {
      const url = `${prefix}${path}` || './';

      test(`${url}: opens over the page without moving anything`, async ({ page }) => {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        await expect(toggle(page)).toHaveAccessibleName(open);
        const before = await positions(page);

        await toggle(page).click();

        await expect(toggle(page)).toHaveAccessibleName(close);
        await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
        expect(await positions(page)).toEqual(before);
        expect(await onTop(page, '#site-nav')).toBe(true);
        expect(await onTop(page, '.lang-switch a[lang="el"]')).toBe(true);
        if (path) expect(await onTop(page, '.case-bar')).toBe(false);

        await toggle(page).click();
        await expect(menu(page)).toBeHidden();
        expect(await positions(page)).toEqual(before);
      });

      test(`${url}: the page behind is dimmed, and a tap there only closes`, async ({ page }) => {
        await page.goto(url);
        const address = page.url();
        await toggle(page).click();
        await expect(page.locator('.menu-scrim')).toBeVisible();

        await page.mouse.click(8, 800);

        await expect(menu(page)).toBeHidden();
        await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('.menu-scrim')).toHaveCount(0);
        expect(page.url()).toBe(address);
      });
    }
  }

  test('lies over the back to top button', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 320 });
    await page.goto('./');
    await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
    const backToTop = page.getByRole('button', { name: 'Back to top' });
    await expect(backToTop).toHaveAttribute('tabindex', '0');
    // It shows on the way up, which it can tell only once it has seen the way down.
    await page.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }));
    await expect(backToTop).toBeVisible();
    await expect.poll(() => onTop(page, 'button[aria-label="Back to top"]')).toBe(true);

    await toggle(page).click();

    expect(await onTop(page, 'button[aria-label="Back to top"]')).toBe(false);
  });

  test('closes on the name and on the current language, also with a hash', async ({ page }) => {
    for (const name of ['Paris Tataridis', 'English']) {
      await page.goto('./#stack');
      await toggle(page).click();

      await page.locator('header').getByRole('link', { name, exact: true }).click();

      await expect(menu(page)).toBeHidden();
    }
  });

  test('scrolls on a short screen and keeps the language switch in reach', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 260 });
    await page.goto('el/');
    await toggle(page).click();

    const box = await menu(page).boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(260);
    expect(await onTop(page, '.lang-switch a[lang="en"]')).toBe(true);
    await menu(page).getByRole('link').last().click();
    await expect(page).toHaveURL(/#contact$/);
  });
});

test.describe('Pause motion button', () => {
  for (const [width, height] of [
    [1440, 900],
    [800, 900],
  ]) {
    for (const prefix of ['', 'el/']) {
      test(`${prefix || 'en'} at ${width}px: a 44px icon clear of the hero content`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        // Still labels, so that the overlap check does not depend on the moment.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(prefix || './');
        await page.evaluate(() => document.fonts.ready);

        const result = await page.evaluate(() => {
          const button = document.querySelector('.hero-pause')!.getBoundingClientRect();
          const wrap = document.querySelector('#hero .wrap')!.getBoundingClientRect();
          const covered = [...document.querySelectorAll('#hero h1, #hero p, #hero .btn')]
            .filter((element) => {
              const box = element.getBoundingClientRect();
              return !(
                box.right <= button.left ||
                box.left >= button.right ||
                box.bottom <= button.top ||
                box.top >= button.bottom
              );
            })
            .map((element) => element.textContent);
          return {
            size: [button.width, button.height],
            covered,
            offEdge: Math.abs(button.right - wrap.right),
          };
        });

        expect(result.size).toEqual([44, 44]);
        expect(result.covered).toEqual([]);
        expect(result.offEdge).toBeLessThanOrEqual(1);
      });
    }
  }
});

test.describe('Pause motion on phones', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const [prefix, open, pause, play] of [
    ['', 'Open menu', 'Pause motion', 'Play motion'],
    ['el/', 'Άνοιγμα μενού', 'Παύση κίνησης', 'Έναρξη κίνησης'],
  ]) {
    test(`${prefix || 'en'}: it is a row in the menu, not a button on the hero`, async ({
      page,
    }) => {
      await page.goto(prefix || './');
      await expect(page.locator('.hero-pause')).toBeHidden();

      await page.getByRole('button', { name: open }).click();
      await page.locator('#site-nav').getByRole('button', { name: pause }).click();
      await page.getByRole('button', { name: open }).click();

      await expect(page.locator('#site-nav').getByRole('button', { name: play })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('a case study offers no pause', async ({ page }) => {
    await page.goto('projects/ever-after/');
    await page.getByRole('button', { name: 'Open menu' }).click();

    await expect(page.locator('.menu-motion')).toHaveCount(0);
  });
});
