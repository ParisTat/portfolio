import { expect, test, type Page } from '@playwright/test';

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const top = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().top));

/** Records the scroll position on every frame for the next second and a half. */
const record = (page: Page) =>
  page.evaluate(() => {
    const seen: number[] = [];
    (window as unknown as { __y: number[] }).__y = seen;
    const end = performance.now() + 1500;
    const tick = () => {
      seen.push(Math.round(window.scrollY));
      if (performance.now() < end) requestAnimationFrame(tick);
    };
    tick();
  });
const recorded = (page: Page) => page.evaluate(() => (window as unknown as { __y: number[] }).__y);

const navLink = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name });

test.describe('Gliding to sections', () => {
  // Without a GPU (CI) a full-size hero starves the frames these tests count.
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.25 });
    }),
  );

  for (const [name, id] of [
    ['Projects', 'projects'],
    ['Stack', 'stack'],
    ['Experience', 'experience'],
  ]) {
    test(`${name} glides, lands below the header and takes the focus`, async ({ page }) => {
      await page.goto('/');
      await record(page);

      await navLink(page, name).click();

      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toBeFocused();
      await expect.poll(() => top(page, `#${id}`)).toBe(80);
      const positions = new Set(await recorded(page));
      expect(positions.size).toBeGreaterThan(10);
    });
  }

  test('Tab carries on from the section, and back and forward still work', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'See my work' }).press('Enter');
    await expect.poll(() => top(page, '#projects')).toBe(80);
    const landed = await scrollY(page);

    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#projects')))).toBe(
      true,
    );

    await page.goBack();
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.goForward();
    await expect(page).toHaveURL(/#projects$/);
    await expect.poll(async () => Math.abs((await scrollY(page)) - landed)).toBeLessThan(200);
  });

  test('the logo and back to top glide up', async ({ page }) => {
    await page.goto('/');
    for (const name of ['Paris Tataridis', 'Back to top']) {
      // A key ends the last glide, whose final frames can still undo the jump below.
      await page.keyboard.press('Shift');
      await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));
      await record(page);

      await page.getByRole(name === 'Back to top' ? 'button' : 'link', { name }).click();

      await expect.poll(() => scrollY(page)).toBe(0);
      expect(new Set(await recorded(page)).size).toBeGreaterThan(10);
    }
  });

  test('a wheel turn stops it at once', async ({ page }) => {
    await page.goto('/');
    await navLink(page, 'Contact').click();
    await expect.poll(() => scrollY(page)).toBeGreaterThan(200);

    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(150);
    const stopped = await scrollY(page);
    await page.waitForTimeout(600);

    expect(await scrollY(page)).toBe(stopped);
    expect(await top(page, '#contact')).toBeGreaterThan(200);
  });

  test('jumps under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await record(page);

    await navLink(page, 'Stack').click();

    await expect.poll(() => top(page, '#stack')).toBe(80);
    await page.waitForTimeout(300);
    expect(new Set(await recorded(page)).size).toBeLessThanOrEqual(2);
  });

  test('arriving with a hash, and reloading, do not glide', async ({ page }) => {
    await page.addInitScript(() => {
      // The first frames after the page is shown.
      const seen: number[] = [];
      (window as unknown as { __y: number[] }).__y = seen;
      window.addEventListener('pagereveal', () => {
        const tick = () => {
          seen.push(Math.round(window.scrollY));
          if (seen.length < 30) requestAnimationFrame(tick);
        };
        tick();
      });
    });
    await page.goto('/#experience');
    for (const step of ['load', 'reload']) {
      if (step === 'reload') await page.reload();
      await expect.poll(async () => (await recorded(page)).length).toBe(30);
      // The browser's own restore after a reload can sit a few pixels off the first landing.
      await expect
        .poll(async () => Math.abs((await top(page, '#experience')) - 80))
        .toBeLessThan(40);
      const positions = (await recorded(page)).filter((y) => y > 0);
      expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(200);
    }
  });

  for (const { prefix, open, link } of [
    { prefix: '', open: 'Open menu', link: 'Stack' },
    { prefix: 'el/', open: 'Άνοιγμα μενού', link: 'Τεχνολογίες' },
  ]) {
    test(`${prefix || 'en'}: a link in the phone menu closes it and glides`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(prefix || './');
      await page.getByRole('button', { name: open }).click();
      await record(page);

      await page.locator('#site-nav').getByRole('link', { name: link }).click();

      await expect(page.locator('#site-nav')).toBeHidden();
      await expect.poll(() => top(page, '#stack')).toBe(80);
      await expect(page.locator('#stack')).toBeFocused();
      expect(new Set(await recorded(page)).size).toBeGreaterThan(10);
    });
  }

  test('a header link on a Greek case study page arrives on the Greek home', async ({ page }) => {
    await page.goto('el/projects/ever-after/');

    await page.locator('#site-nav').getByRole('link', { name: 'Τεχνολογίες' }).click();

    await expect(page).toHaveURL(/\/portfolio\/el\/#stack$/);
    await expect.poll(() => top(page, '#stack')).toBe(80);
  });

  test('a header link on a case study page arrives on the section without gliding', async ({
    page,
  }) => {
    await page.goto('projects/ever-after/');

    await navLink(page, 'Stack').click();

    await expect(page).toHaveURL(/\/portfolio\/#stack$/);
    await expect.poll(() => top(page, '#stack')).toBe(80);
  });
});
