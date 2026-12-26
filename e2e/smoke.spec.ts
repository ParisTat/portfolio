import { expect, test } from '@playwright/test';

test.describe('Portfolio smoke test', () => {
  test('loads the homepage with a visible heading', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('loads without console errors or CSP violations', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => consoleErrors.push(error.message));
    await page.addInitScript(() => {
      const violations: string[] = [];
      (window as unknown as { __cspViolations: string[] }).__cspViolations = violations;
      document.addEventListener('securitypolicyviolation', (event) => {
        violations.push(`${event.violatedDirective} ${event.blockedURI}`);
      });
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const cspViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
    );
    expect(cspViolations).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  // Guards the Tailwind v4 cascade-layer trap: unlayered CSS in index.css silently overrides utilities.
  test('keeps the header stuck to the top while scrolling', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('header')).toHaveCSS('position', 'sticky');
    await page.mouse.wheel(0, 2000);
    await expect
      .poll(() => page.locator('header').evaluate((el) => el.getBoundingClientRect().top))
      .toBe(0);
  });

  test('has no horizontal scroll at phone width', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  for (const width of [390, 1280]) {
    test(`back to top covers nothing in the footer at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/');
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
      );
      const button = page.getByRole('button', { name: 'Back to top' });
      await expect(button).toBeVisible();

      const top = async () => (await button.boundingBox())?.y ?? 0;
      for (const item of await page.locator('footer p, footer a').all()) {
        const box = await item.boundingBox();
        await expect.poll(top).toBeGreaterThanOrEqual((box?.y ?? 0) + (box?.height ?? 0));
      }
    });
  }

  test('the phone menu opens, closes on Escape and follows a link', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const toggle = page.locator('header button[aria-controls="site-nav"]');
    const contact = page.getByRole('navigation', { name: 'Main' }).getByRole('link', {
      name: 'Contact',
    });
    await expect(contact).toBeHidden();

    await toggle.click();
    await expect(contact).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(contact).toBeHidden();

    await toggle.click();
    await contact.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#contact')).toBeInViewport();
  });

  test('shows a still hero under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const label = page.locator('.orb').first();

    await expect(page.getByRole('button', { name: 'Play motion' })).toBeVisible();
    const before = await label.getAttribute('style');
    // Long enough for a running animation to move the label.
    await page.waitForTimeout(600);
    expect(await label.getAttribute('style')).toBe(before);
  });

  test('the CV download link points to a downloadable pdf', async ({ page }) => {
    await page.goto('/');

    const cvLink = page.locator('#hero').getByRole('link', { name: 'Download CV' });
    await expect(cvLink).toBeVisible();
    await expect(cvLink).toHaveAttribute('href', /\.pdf$/);
    await expect(cvLink).toHaveAttribute('download', /.+/);
  });

  test('the contact form fields are reachable by their labels', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByLabel('Name')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Message')).toBeVisible();
  });

  test('submitting the contact form shows a success message without a real network request', async ({
    page,
  }) => {
    let requestCount = 0;
    await page.route('https://api.web3forms.com/**', async (route) => {
      requestCount += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'Email sent' }),
      });
    });

    await page.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (event) => {
        document.body.dataset.violation = event.violatedDirective;
      }),
    );
    await page.goto('/');
    await page.getByLabel('Name').fill('Jane Doe');
    await page.getByLabel('Email').fill('jane@example.com');
    await page.getByLabel('Message').fill('Hello, this is a Playwright smoke test message.');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(page.getByText(/thanks! your message has been sent/i)).toBeVisible();
    expect(requestCount).toBe(1);
    await expect(page.locator('body')).not.toHaveAttribute('data-violation');
  });
});
