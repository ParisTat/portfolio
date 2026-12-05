import { expect, test } from '@playwright/test';

const PAGES = [
  { cardTitle: 'A Black holes website', slug: 'black-holes' },
  { cardTitle: 'A wedding website', slug: 'ever-after' },
];

test.describe('Case study pages', () => {
  for (const { cardTitle, slug } of PAGES) {
    test(`opens the ${slug} case study from its project card and returns to #projects`, async ({
      page,
    }) => {
      await page.goto('/');
      const card = page.locator('#projects').locator('div', {
        has: page.getByRole('heading', { name: cardTitle }),
      });
      await card.getByRole('link', { name: /read the case study/i }).first().click();

      await expect(page).toHaveURL(new RegExp(`/portfolio/projects/${slug}/$`));
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: 'Problem' })).toBeVisible();

      await page.getByRole('link', { name: /back to projects/i }).first().click();
      await expect(page).toHaveURL(/\/portfolio\/#projects$/);
      await expect(page.locator('#projects')).toBeInViewport();
    });

    test(`${slug} page ships the CSP and loads without console errors or violations`, async ({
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
      expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('has no horizontal scroll at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('projects/ever-after/');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
