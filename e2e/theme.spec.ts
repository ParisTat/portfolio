import { expect, test, type Page } from '@playwright/test';

const PAPER = 'rgb(247, 243, 234)';
const NIGHT = 'rgb(7, 8, 12)';

const toggle = (page: Page) => page.getByRole('button', { name: 'Light theme' });
const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

test.describe('Light theme', () => {
  test('is dark by default, whatever the system prefers', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');

    expect(await background(page)).toBe(NIGHT);
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false');
  });

  test('the choice survives a reload and holds on the case study pages', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');

    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => background(page)).toBe(PAPER);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f7f3ea');

    await page.reload();
    expect(await background(page)).toBe(PAPER);
    await page.goto('projects/ever-after/');
    expect(await background(page)).toBe(PAPER);
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });

  test('a page reached by going back shows the theme chosen since', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Read the case study for Ever After' }).click();
    await toggle(page).click();

    await page.goBack();

    await expect(page).toHaveURL(/\/portfolio\/$/);
    await expect.poll(() => background(page)).toBe(PAPER);
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
  });

  test('a saved light theme is there before the app script runs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'light'));
    // Without the app nothing but the head script can set the theme.
    await page.route('**/assets/*.js', (route) => route.abort());

    await page.goto('/');

    await expect(page.locator('#root')).toBeEmpty();
    expect(await background(page)).toBe(PAPER);
  });

  test('follows a change made in another tab', async ({ context, page }) => {
    await page.goto('/');
    const other = await context.newPage();
    await other.goto('/');

    await toggle(other).click();

    await expect.poll(() => background(page)).toBe(PAPER);
  });

  for (const { prefix, open, label } of [
    { prefix: '', open: 'Open menu', label: 'Light theme' },
    { prefix: 'el/', open: 'Άνοιγμα μενού', label: 'Φωτεινό θέμα' },
  ]) {
    test(`${prefix || 'en'}: on a phone the switch is a labelled row in the menu`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(prefix || './');
      const row = page.locator('#site-nav').getByRole('button', { name: label });
      await expect(row).toBeHidden();

      await page.getByRole('button', { name: open }).click();
      await expect(row.getByText(label)).toBeVisible();
      const box = (await row.boundingBox())!;
      expect(box.width).toBeGreaterThan(250);
      expect(box.height).toBe(44);
      await row.click();

      await expect.poll(() => background(page)).toBe(PAPER);
    });

    test(`${prefix || 'en'}: from md up the switch is a 44px icon in the bar`, async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 800 });
      await page.goto(prefix || './');
      await page.evaluate(() => document.fonts.ready);
      const box = (await page.getByRole('button', { name: label }).boundingBox())!;

      expect([box.width, box.height]).toEqual([44, 44]);
      expect(box.y + box.height).toBeLessThanOrEqual(64);
      expect(box.x + box.width).toBeLessThanOrEqual(768);
    });

    test(`${prefix || 'en'}: a saved light theme is there before the app on a case study`, async ({
      page,
    }) => {
      await page.addInitScript(() => localStorage.setItem('theme', 'light'));
      await page.route('**/assets/*.js', (route) => route.abort());

      await page.goto(`${prefix}projects/ever-after/`);

      await expect(page.locator('#root')).toBeEmpty();
      expect(await background(page)).toBe(PAPER);
    });
  }

  test('switching language keeps the theme and the section', async ({ page }) => {
    await page.goto('./');
    await toggle(page).click();
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Stack' })
      .click();

    // Landed, so that Stack is the section in view.
    await expect
      .poll(() =>
        page.locator('#stack').evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBe(80);

    await page.locator('header').getByRole('link', { name: 'Ελληνικά' }).click();

    await expect(page).toHaveURL(/\/portfolio\/el\/#stack$/);
    expect(await background(page)).toBe(PAPER);
    await expect(page.locator('#stack')).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Φωτεινό θέμα' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
