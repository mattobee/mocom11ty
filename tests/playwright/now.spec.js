import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const projects = [
  ['Eventua11y', 'https://eventua11y.com/'],
  ['Slow Down Design', 'https://slowdown.design/'],
  ['Ablebase', 'https://ablebase.org/'],
];

test.use({ viewport: { width: 320, height: 800 } });

test('Now has an update date, the expected heading outline and a podcast list', async ({
  page,
}) => {
  await page.goto('/now/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveAccessibleName(
    'Now'
  );
  const header = main.locator('.page-header');
  await expect(header.getByText(/^Updated\b/)).toBeVisible();
  await expect(header.locator('time:visible')).toHaveAttribute(
    'datetime',
    /^\d{4}-\d{2}-\d{2}/
  );
  await expect(main.getByRole('heading', { level: 2 })).toHaveText([
    'Working on',
    'Learning about',
    'Wondering about',
    'Listening',
    'Reading',
    'Watching',
  ]);
  await expect(main.locator('hgroup > p')).toHaveText([
    'Podcasts',
    'Books and audiobooks',
    'Shows and movies',
  ]);

  // The final section has a native, non-empty list, regardless of its entries.
  const podcasts = main
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Listening' }) });
  const items = podcasts.getByRole('listitem');
  await expect(items.first()).toBeVisible();
  for (const item of await items.all()) {
    await expect(item.getByRole('link', { name: /\S/ })).toHaveCount(1);
  }
});

test('Now lists the active projects in keyboard order at 320px', async ({
  page,
}) => {
  await page.goto('/now/');
  const main = page.getByRole('main');
  const items = main
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Working on' }) })
    .getByRole('listitem');

  await expect(items).toHaveCount(projects.length);
  for (const [index, [name, href]] of projects.entries()) {
    const link = items.nth(index).getByRole('link');
    await expect(link).toHaveAccessibleName(name);
    await expect(link).toHaveAttribute('href', href);
  }

  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );

  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();

  for (const [name] of projects) {
    const link = items.getByRole('link', { name, exact: true });
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    await expect(link).not.toHaveCSS('outline-style', 'none');
    await expect(link).not.toHaveCSS('outline-width', '0px');
  }
});

for (const colorScheme of ['light', 'dark']) {
  test(`Now passes automated accessibility checks in ${colorScheme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/now/');
    await page.getByRole('heading', { name: 'Now', level: 1 }).waitFor();
    // Scan the settled colours, not the intermediate frames of the heading fade.
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((animation) => animation.finished)
      )
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
