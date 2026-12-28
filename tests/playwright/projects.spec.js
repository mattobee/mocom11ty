import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Projects keeps its reading order as the bento grid reflows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  await expect(
    page.getByRole('heading', { name: 'Projects', level: 1 })
  ).toBeVisible();
  const projects = page.getByRole('main').getByRole('list');
  const cards = projects.getByRole('listitem');
  const titles = projects.getByRole('heading', { level: 2 });
  const desktopOrder = await titles.allTextContents();
  expect(desktopOrder[0]).toBe('Ordering kidney tests and viewing the results');
  expect(desktopOrder[3]).toBe(
    'Osborne & Little’s fabric and wallpaper collections'
  );
  const osborne = cards.nth(3);
  await expect(
    osborne.getByText('for Red Ant / Osborne & Little')
  ).toBeVisible();
  expect(desktopOrder[1]).toBe(
    'A platform for managing mergers and acquisitions'
  );
  const myimo = cards.nth(1);
  await expect(myimo.getByText('myIMO', { exact: true })).toBeVisible();
  await expect(myimo.getByText('for McKinsey & Company')).toBeVisible();
  await expect(myimo).not.toContainText('Nearform');
  await expect(myimo.locator('img')).toHaveAttribute(
    'src',
    '/images/clients/mckinsey.svg'
  );
  const virginMedia = cards.nth(2);
  expect(desktopOrder[2]).toBe('One app for Virgin Media and O2');
  expect(desktopOrder.at(-1)).toBe(
    'Online shops and communities for classic toy brands'
  );
  await expect(
    virginMedia.getByText('Virgin Media O2', { exact: true })
  ).toBeVisible();
  const footer = virginMedia.locator(
    '.project__description + .project__meta:last-child'
  );
  await expect(footer).toHaveText(
    /Virgin Media O2\s+for Nearform \/ Virgin Media O2\s+Native mobile app/
  );

  const left = await cards.first().boundingBox();
  const right = await myimo.boundingBox();

  const covidCards = cards.filter({ hasText: /COVID Alert (NY|PA)/ });
  await expect(covidCards).toHaveCount(2);
  const covidFirst = await covidCards.first().boundingBox();
  const covidSecond = await covidCards.last().boundingBox();
  expect(covidFirst.y).toBe(covidSecond.y);
  const covidHeadings = await covidCards
    .getByRole('heading')
    .evaluateAll((headings) =>
      headings.map((heading) => heading.getBoundingClientRect().top)
    );
  expect(covidHeadings[0]).toBe(covidHeadings[1]);
  expect(covidFirst.width).toBeCloseTo(covidSecond.width);
  expect(covidFirst.x).toBeCloseTo(left.x);
  expect(covidSecond.x + covidSecond.width).toBeCloseTo(right.x + right.width);

  const desktopCards = await cards.evaluateAll((items) =>
    items.map((item) => {
      const { x, y, width } = item.getBoundingClientRect();
      const length = item
        .querySelector('.project__description')
        .textContent.trim().length;
      return { x, y, width, length };
    })
  );
  const rowCounts = new Map();
  for (const { y } of desktopCards) {
    rowCounts.set(y, (rowCounts.get(y) ?? 0) + 1);
  }
  expect(Math.max(...rowCounts.values())).toBe(2);

  let previousSplit;
  for (let index = 0; index + 1 < desktopCards.length; index += 2) {
    const [left, right] = desktopCards.slice(index, index + 2);
    expect(left.y).toBe(right.y);
    expect(left.x).toBeLessThan(right.x);
    const split = Math.sign(Math.round(left.width - right.width));
    expect(split).not.toBe(previousSplit);
    if (split !== 0 && left.length !== right.length) {
      expect(split).toBe(Math.sign(left.length - right.length));
    }
    previousSplit = split;
  }

  const marks = projects.locator('img');
  await expect(marks).toHaveCount(18);
  for (const mark of await marks.all()) {
    await expect(mark).toHaveAttribute('alt', '');
    await expect(mark).toHaveAttribute('src', /\.svg(?:#\w+)?$/);
    await expect(mark).toHaveAttribute('width', /^[1-9]\d*$/);
    await expect(mark).toHaveAttribute('height', /^[1-9]\d*$/);
    await mark.scrollIntoViewIfNeeded();
    await expect
      .poll(() => mark.evaluate((img) => img.naturalWidth))
      .toBeGreaterThan(0);
    expect(await mark.evaluate((img) => img.nextElementSibling?.tagName)).toBe(
      'H2'
    );
  }

  await page.setViewportSize({ width: 320, height: 800 });
  expect(await titles.allTextContents()).toEqual(desktopOrder);
  const positions = await cards.evaluateAll((items) =>
    items.map((item) => {
      const { left, top } = item.getBoundingClientRect();
      return { left, top };
    })
  );
  for (const [index, position] of positions.entries()) {
    expect(position.left).toBe(positions[0].left);
    if (index > 0)
      expect(position.top).toBeGreaterThan(positions[index - 1].top);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('Projects reflows with enlarged text and skips to main without shifting the masthead', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/projects/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );

  const masthead = page.getByRole('banner');
  const before = await masthead.boundingBox();
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  expect((await masthead.boundingBox()).y).toBe(before.y);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  expect(errors).toEqual([]);
});
