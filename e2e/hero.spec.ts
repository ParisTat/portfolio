import { expect, test, type Page } from '@playwright/test';
import { lastReveal, recordReveals } from './reveals';

const toggle = (page: Page) => page.locator('.theme-toggle');
const ghost = (page: Page) => page.locator('.hero-ghost');

/** The ghost lives 900 ms, so its arrival is recorded rather than waited for. */
const watchForRing = (page: Page) =>
  page.evaluate(() => {
    new MutationObserver((records) => {
      const added = records.flatMap((record) => [...record.addedNodes]);
      if (added.some((node) => (node as Element).classList?.contains('hero-ghost')))
        document.body.dataset.ringed = 'yes';
    }).observe(document.body, { childList: true, subtree: true });
  });
const ringPlayed = (page: Page) =>
  expect(page.locator('body')).toHaveAttribute('data-ringed', 'yes');

/** The colour on screen at the middle of the star, as the visitor sees it. */
const star = async (page: Page) => {
  const { x, y } = await page.locator('#hero').evaluate((hero) => {
    const box = hero.getBoundingClientRect();
    const [left, top] = hero.style.getPropertyValue('--hole-at').split(' ').map(parseFloat);
    return { x: box.left + left, y: box.top + top };
  });
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: 'css' });
  const [r, g, b] = await page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const context = new OffscreenCanvas(1, 1).getContext('2d')!;
    context.drawImage(image, 0, 0);
    return [...context.getImageData(0, 0, 1, 1).data];
  }, png.toString('base64'));
  if (r > 150 && g > 40 && b < 160) return 'sun';
  return r + g + b < 60 ? 'blackHole' : `rgb(${r}, ${g}, ${b})`;
};

const watchErrors = async (page: Page) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.exposeFunction('reportViolation', (text: string) => errors.push(text));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) =>
      (window as unknown as { reportViolation: (t: string) => void }).reportViolation(
        event.violatedDirective,
      ),
    ),
  );
  return errors;
};

test.describe('Hero star', () => {
  // Without a GPU (CI) the sun is slow enough for the renderer to give up animating, as it should.
  // A canvas of a quarter of the resolution keeps the motion under test.
  test.beforeEach(({ page }) =>
    page.addInitScript(() =>
      Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.25 }),
    ),
  );

  for (const prefix of ['', 'el/']) {
    for (const width of [1280, 390]) {
      test(`${prefix || 'en'} at ${width}px: a sun in light, a black hole in dark`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(prefix || './');
        await expect.poll(() => star(page)).toBe('blackHole');

        await page.evaluate(() => localStorage.setItem('theme', 'light'));
        await page.reload();

        await expect.poll(() => star(page)).toBe('sun');
      });
    }
  }

  test('switching at the hero plays the ring, without a page reveal', async ({ page }) => {
    const errors = await watchErrors(page);
    await page.goto('./');
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        document.body.dataset.revealed = 'yes';
        return start(update);
      };
    });

    await watchForRing(page);

    await toggle(page).click();

    await ringPlayed(page);
    await expect(ghost(page)).toHaveCount(0);
    await expect.poll(() => star(page)).toBe('sun');
    await expect(page.locator('body')).not.toHaveAttribute('data-revealed');
    await expect(page.locator('[data-look]')).toHaveCount(0);

    await toggle(page).click();
    await expect(ghost(page)).toHaveCount(0);
    await expect.poll(() => star(page)).toBe('blackHole');
    expect(errors).toEqual([]);
  });

  test('a second switch during the ring waits for it, then plays', async ({ page }) => {
    await page.goto('./');

    // Both presses in one task, so that no frame of the ring can pass between them.
    const midRing = await toggle(page).evaluate(async (button: HTMLElement) => {
      button.click();
      await new Promise((next) => setTimeout(next));
      button.click();
      await new Promise((next) => setTimeout(next));
      return {
        theme: document.documentElement.dataset.theme,
        pressed: button.getAttribute('aria-pressed'),
      };
    });

    // The page is still on its way to light; only the switch has moved back.
    expect(midRing).toEqual({ theme: 'light', pressed: 'false' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(ghost(page)).toHaveCount(0);
    await expect(page.locator('[data-look]')).toHaveCount(0);
    await expect.poll(() => star(page)).toBe('blackHole');
  });

  for (const motion of ['no-preference', 'reduce'] as const) {
    test(`holding Enter switches once (motion: ${motion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion });
      await page.goto('./');
      await page.evaluate(() => {
        new MutationObserver((records) => {
          const count = Number(document.body.dataset.switches ?? 0) + records.length;
          document.body.dataset.switches = String(count);
        }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
      });
      await toggle(page).focus();

      // Every further `down` without an `up` is a key repeat.
      for (let i = 0; i < 8; i++) await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');

      await expect(ghost(page)).toHaveCount(0);
      await expect(page.locator('body')).toHaveAttribute('data-switches', '1');
      await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    });
  }

  for (const still of ['reduced motion', 'pause'] as const) {
    test(`with ${still} the switch is instant`, async ({ page }) => {
      if (still === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('./');
      if (still === 'pause') await page.getByRole('button', { name: 'Pause motion' }).click();

      await toggle(page).click();

      expect(await ghost(page).count()).toBe(0);
      expect(await star(page)).toBe('sun');
    });
  }

  test('from the phone menu: it closes and the ring plays', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('el/');
    await page.getByRole('button', { name: 'Άνοιγμα μενού' }).click();

    await watchForRing(page);

    await toggle(page).click();

    await expect(page.locator('#site-nav')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Άνοιγμα μενού' })).toBeFocused();
    await ringPlayed(page);
    await expect(ghost(page)).toHaveCount(0);
    await expect.poll(() => star(page)).toBe('sun');
  });

  test('scrolling away during the ring leaves no old colours behind', async ({ page }) => {
    await page.goto('./');
    await toggle(page).click();

    await page.evaluate(() => window.scrollTo({ top: 3000, behavior: 'instant' }));

    await expect(ghost(page)).toHaveCount(0);
    await expect(page.locator('[data-look]')).toHaveCount(0);
  });

  test('coming back from a case study shows the sun, with the picture carried', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'light'));
    await recordReveals(page);
    await page.goto('./');
    await page.getByRole('link', { name: 'Read the case study for Ever After' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Problem' })).toBeVisible();

    await page.locator('.case-bar a').click();

    await expect.poll(() => lastReveal(page)).toEqual({ transition: true, named: true });
    // Arriving may still move the page to where the link pointed.
    await expect(async () => {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      expect(await star(page)).toBe('sun');
    }).toPass();
  });

  test('without WebGL the light hero is a still sun', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('theme', 'light');
      HTMLCanvasElement.prototype.getContext = () => null;
    });

    await page.goto('./');

    await expect(page.locator('#hero')).not.toHaveClass(/\bgl\b/);
    await expect.poll(() => star(page)).toBe('sun');
  });
});
