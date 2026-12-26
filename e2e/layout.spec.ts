import { expect, test, type Page } from '@playwright/test';

/** 40rem, the one measure of the text under the section headings. */
const MEASURE = '640px';

for (const prefix of ['', 'el/']) {
  for (const width of [768, 1280, 1920]) {
    test(`${prefix || 'en'} at ${width}px: the section intros share one measure`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(prefix || './');

      for (const section of ['stack', 'experience', 'ai', 'contact']) {
        await expect(page.locator(`#${section} .lede`)).toHaveCSS('max-width', MEASURE);
      }
    });
  }
}

/** A stats file, as CI has none: enough weeks with uneven counts to draw the chart. */
const STATS = {
  generatedAt: '2026-12-01T00:00:00.000Z',
  login: 'example',
  totalContributions: 100,
  languages: [],
  weeks: Array.from({ length: 18 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => ({
      date: new Date(Date.UTC(2026, 6, 5 + week * 7 + day)).toISOString().slice(0, 10),
      count: week % 3 === 0 ? 0 : week,
    })),
  ),
};

/** Every label box that overlaps a box of the hero text, at this moment. */
const collisions = (page: Page) =>
  page.evaluate(() => {
    const text = [...document.querySelectorAll('#hero > .wrap :is(h1, p, .btn)')];
    return [...document.querySelectorAll('#hero > .orb')].flatMap((orb) => {
      const a = orb.getBoundingClientRect();
      if (!a.width) return [];
      const off = a.left < 0 || a.right > document.documentElement.clientWidth;
      return text
        .filter((element) => {
          const b = element.getBoundingClientRect();
          return a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
        })
        .map((element) => `${orb.textContent} over ${element.tagName}`)
        .concat(off ? [`${orb.textContent} off screen`] : []);
    });
  });

for (const prefix of ['', 'el/']) {
  for (const [width, height] of [
    [320, 640],
    [375, 667],
    [412, 915],
    [768, 900],
    [821, 600],
    [1024, 600],
    [1024, 768],
    [1440, 900],
  ]) {
    test(`${prefix || 'en'} at ${width}x${height}: nothing crosses the hero text`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      // The labels move the same without WebGL, and a fake clock can then run a whole orbit fast.
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
      await page.clock.install();
      await page.goto(prefix || './');
      await page.evaluate(() => document.fonts.ready);
      // The pointer tilts the orbit: furthest to one side.
      await page.mouse.move(1, height - 1);

      const found = new Set<string>();
      for (let step = 0; step < 82; step++) {
        await page.clock.runFor(500);
        for (const collision of await collisions(page)) found.add(collision);
      }
      expect([...found]).toEqual([]);

      // The star itself clears the heading where the text is below it.
      if (width <= 820) {
        const { star, heading } = await page.locator('#hero').evaluate((hero) => ({
          star: parseFloat(hero.style.getPropertyValue('--hole-at').split(' ')[1]),
          heading:
            hero.querySelector('h1')!.getBoundingClientRect().top -
            hero.getBoundingClientRect().top,
        }));
        expect(heading - star).toBeGreaterThanOrEqual(Math.min(width * 0.115, height * 0.07) * 1.5);
      }
    });
  }
}

for (const prefix of ['', 'el/']) {
  test(`${prefix || 'en'}: stack and AI open like the other sections`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(prefix || './');
    const left = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) => Math.round(el.getBoundingClientRect().left));
    const edge = await left('#experience h2');

    for (const selector of [
      '#stack h2',
      '#stack .lede',
      '#stack ul',
      '#ai h2',
      '#ai .lede',
      '#ai ol',
    ]) {
      expect(await left(selector), selector).toBe(edge);
    }
    const table = await page.locator('#stack ul').evaluate((el) => el.clientWidth);
    expect(table).toBeGreaterThan(1200);
  });

  test(`${prefix || 'en'}: desktop spacing and chart height`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route('**/github-stats.json', (route) => route.fulfill({ json: STATS }));
    await page.goto(prefix || './');
    await expect(page.locator('.weeks i').first()).toBeAttached();

    const gap = await page.evaluate(
      () =>
        document.querySelector('#ai h2')!.getBoundingClientRect().top -
        document.querySelector('#experience .grid')!.getBoundingClientRect().bottom,
    );
    expect(gap).toBeGreaterThan(140);
    expect(gap).toBeLessThan(180);
    const tallest = await page
      .locator('.weeks i')
      .evaluateAll((bars) => Math.max(...bars.map((bar) => (bar as HTMLElement).offsetHeight)));
    expect(tallest).toBeGreaterThan(100);
    expect(tallest).toBeLessThanOrEqual(140);
  });

  test(`${prefix || 'en'}: phone buttons share a width`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(prefix || './');
    const widths = (selector: string) =>
      page
        .locator(selector)
        .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));

    const [work, cv] = await widths('#hero > .wrap .btn');
    expect(work).toBeCloseTo(cv, 0);
    const [download, linkedIn, gitHub] = await widths('#contact .btns .btn');
    expect(linkedIn).toBeCloseTo(gitHub, 0);
    expect(download).toBeGreaterThan(linkedIn * 1.9);
  });
}

for (const [width, height] of [
  [320, 640],
  [375, 667],
  [412, 915],
]) {
  test(`${width}x${height} without WebGL: the still sun stays clear of the heading`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('theme', 'light');
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('el/');
    await page.evaluate(() => document.fonts.ready);

    await expect
      .poll(() =>
        page.locator('#hero').evaluate((hero) => {
          const radius = parseFloat(hero.style.getPropertyValue('--hole-r'));
          const star = parseFloat(hero.style.getPropertyValue('--hole-at').split(' ')[1]);
          const heading = hero.querySelector('h1')!.getBoundingClientRect().top;
          // The gradient is transparent from this many radii out.
          const reaches = getComputedStyle(hero).backgroundImage.includes(`${radius * 1.75}px`);
          return reaches && star + radius * 1.75 <= heading - hero.getBoundingClientRect().top;
        }),
      )
      .toBe(true);
  });
}

for (const [from, link] of [
  ['./', '.proj a.btn-main'],
  ['projects/ever-after/', '.case-bar a'],
]) {
  test(`from ${from}: the old text fades out before the new one fades in`, async ({ page }) => {
    await page.addInitScript(() => {
      window.addEventListener('pagereveal', (event) => {
        void event.viewTransition?.ready.then(() => {
          const timings = document.getAnimations().flatMap((animation) => {
            const effect = animation.effect as KeyframeEffect;
            const { duration, delay } = effect.getTiming();
            const name = effect.pseudoElement;
            return /(old|new)\(root\)$/.test(name ?? '')
              ? [`${name} ${String(duration)}+${delay}`]
              : [];
          });
          sessionStorage.setItem('fade', timings.sort().join(', '));
        });
      });
    });
    await page.goto(from);

    await page.locator(link).first().click();

    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem('fade')))
      .toBe('::view-transition-new(root) 160+90, ::view-transition-old(root) 90+0');
  });
}
