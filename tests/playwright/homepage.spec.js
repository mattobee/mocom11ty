// Basic Playwright test for the homepage
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Homepage', () => {
  test('should load successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(
      'Matt Obee - design technologist specialising in accessibility'
    );
    // Accessibility scan
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('lists exactly three linked logo cards immediately below the hero', async ({
    page,
  }) => {
    await page.goto('/');
    const projects = page.locator('main .hero + section');
    await expect(projects.getByRole('heading', { level: 2 })).toHaveText(
      'Projects'
    );

    const cards = projects.getByRole('listitem');
    await expect(cards).toHaveCount(3);
    const destinations = [
      ['Eventua11y', 'https://eventua11y.com/'],
      ['Slow Down Design', 'https://slowdown.design/'],
      ['Ablebase', 'https://ablebase.org/'],
    ];

    for (const [index, [name, url]] of destinations.entries()) {
      const links = cards.nth(index).getByRole('link');
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAccessibleName(name);
      await expect(links).toHaveText(name);
      await expect(links).toHaveAttribute('href', url);
      await expect(links).not.toHaveAttribute('target', /.+/);

      const logo = links.locator('img');
      await expect(logo).toHaveAttribute('alt', '');
      await expect
        .poll(() => logo.evaluate((img) => img.naturalWidth))
        .toBeGreaterThan(0);
      expect(await logo.evaluate((img) => new URL(img.currentSrc).origin)).toBe(
        new URL(page.url()).origin
      );
    }
  });

  test('keeps project links visible and keyboard operable without images', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.route('**/*', (route) =>
      route.request().resourceType() === 'image'
        ? route.abort()
        : route.continue()
    );
    await page.route('https://ablebase.org/', (route) =>
      route.fulfill({ body: 'Ablebase' })
    );
    await page.goto('/');

    const projects = page.locator('main .hero + section');
    const eventua11y = projects.getByRole('link', {
      name: 'Eventua11y',
      exact: true,
    });
    const slowDown = projects.getByRole('link', {
      name: 'Slow Down Design',
      exact: true,
    });
    const ablebase = projects.getByRole('link', {
      name: 'Ablebase',
      exact: true,
    });

    for (const link of [eventua11y, slowDown, ablebase]) {
      await expect(link).toBeVisible();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320);

    await eventua11y.focus();
    await page.keyboard.press('Tab');
    await expect(slowDown).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(ablebase).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(slowDown).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('https://ablebase.org/');
  });

  test('should display the site header', async ({ page }) => {
    await page.goto('/');
    // Only check the first header in the main document, not inside shadow DOM or web components
    const header = page.locator('body > header');
    await expect(header).toBeVisible();
  });

  test('should load self-hosted fonts', async ({ page }) => {
    const fontRequests = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'font') fontRequests.push(request.url());
    });

    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);

    const pageOrigin = new URL(page.url()).origin;
    expect(
      fontRequests.every((url) => new URL(url).origin === pageOrigin)
    ).toBe(true);
    expect(
      fontRequests.some((url) => url.includes('atkinson-hyperlegible'))
    ).toBe(true);
    expect(fontRequests.some((url) => url.includes('overpass'))).toBe(true);
  });
});
