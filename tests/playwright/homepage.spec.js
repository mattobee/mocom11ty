// Basic Playwright test for the homepage
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Homepage', () => {
  const destinations = [
    [
      'Eventua11y',
      'https://eventua11y.com/',
      'A calendar of accessibility and inclusive design events',
    ],
    [
      'Slow Down Design',
      'https://slowdown.design/',
      'An agent plugin that shows how AI makes design decisions',
    ],
    [
      'Ablebase',
      'https://ablebase.org/',
      'A platform for managing accessibility across teams',
    ],
  ];

  test('should load successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(
      'Matt Obee - design technologist specialising in accessibility'
    );
    // Accessibility scan
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('lists exactly three linked logo cards immediately below the intro', async ({
    page,
  }) => {
    await page.goto('/');
    const intro = page.locator('main .homepage__intro');
    const projects = page.locator('.homepage__intro + .homepage-projects');
    await expect(intro.locator('p')).toHaveCount(2);
    await expect(projects).toHaveRole('list');

    const cards = projects.getByRole('listitem');
    await expect(cards).toHaveCount(3);
    for (const [index, [name, url, description]] of destinations.entries()) {
      const links = cards.nth(index).getByRole('link');
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAccessibleName(`${name} ${description}`);
      await expect(links.getByText(description, { exact: true })).toBeVisible();
      await expect(links).toHaveAttribute('href', url);
      await expect(links).not.toHaveAttribute('target', /.+/);

      const logo = links.getByRole('img', { name, exact: true });
      await expect(logo).toHaveAttribute('alt', name);
      await expect
        .poll(() => logo.evaluate((img) => img.naturalWidth))
        .toBeGreaterThan(0);
      expect(await logo.evaluate((img) => new URL(img.currentSrc).origin)).toBe(
        new URL(page.url()).origin
      );
    }

    await page.setViewportSize({ width: 320, height: 800 });
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320);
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

    const projects = page.locator('main .homepage-projects');
    const links = destinations.map(([name, , description]) =>
      projects.getByRole('link', {
        name: `${name} ${description}`,
        exact: true,
      })
    );
    const [eventua11y, slowDown, ablebase] = links;

    for (const link of links) {
      await expect(link).toBeVisible();
      await expect
        .poll(() => link.getByRole('img').evaluate((img) => img.naturalWidth))
        .toBe(0);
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

  test('shows a static, unlinked grid of past client logos', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/');

    const strip = page.locator('.homepage-projects + .homepage-client-strip');
    const clients = strip.getByRole('list');
    await expect(
      strip.getByRole('heading', { name: 'Past clients', level: 2 })
    ).toHaveCSS('clip-path', 'inset(50%)');
    await expect(clients).toHaveCSS('display', 'grid');
    await expect(strip.getByRole('button')).toHaveCount(0);
    expect(
      await strip.evaluate(
        (element) => element.getAnimations({ subtree: true }).length
      )
    ).toBe(0);
    await expect(clients).toHaveRole('list');
    await expect(clients).toHaveAccessibleName('');
    await expect(clients.getByRole('link')).toHaveCount(0);
    const logos = clients.getByRole('img');
    await expect(logos).toHaveCount(21);
    await expect(logos.last()).toHaveAccessibleName('ECA');
    await expect(logos.last()).toHaveAttribute(
      'src',
      '/images/clients/eca.png'
    );
    await expect(logos.last()).toHaveAttribute('width', '480');
    await expect(logos.last()).toHaveAttribute('height', '216');
    await expect(clients).toHaveText('');

    const names = [
      'Mastercard',
      'Harrods',
      'Holiday Extras',
      'GitHub',
      'McKinsey & Company',
      'Winsor & Newton',
      'Graze',
      'Toys R Us',
      'Hornby',
      'Sony World Photography Awards',
      'Royal College of Speech and Language Therapists',
      'Work-Happy',
      'Virgin Media O2',
      'KidneyIntelX',
      'Commonwealth of Pennsylvania',
      'New York State',
      'Sofology',
      'Medicines and Healthcare products Regulatory Agency',
      'Clinical Practice Research Datalink',
      'Osborne & Little',
      'ECA',
    ];
    for (const [index, name] of names.entries()) {
      const logo = logos.nth(index);
      await expect(logo).toHaveAccessibleName(name);
      await expect(logo).toHaveAttribute('src', /^\/images\/.+\.(svg|png)$/);
      await logo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => logo.evaluate((img) => img.naturalWidth))
        .toBeGreaterThan(0);
    }

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(320);

    const homepageMarks = await logos.evaluateAll((images) =>
      images.map((image) => new URL(image.src).pathname)
    );
    expect(new Set(homepageMarks).size).toBe(homepageMarks.length);
    await page.goto('/projects/');
    const projectMarks = await page
      .locator('.project__mark')
      .evaluateAll((images) =>
        images.map((image) => new URL(image.src).pathname)
      );
    expect(homepageMarks).toEqual(expect.arrayContaining(projectMarks));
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
    expect(fontRequests.some((url) => url.includes('space-grotesk'))).toBe(
      true
    );
  });
});
